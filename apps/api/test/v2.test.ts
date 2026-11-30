import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PGlite } from '@electric-sql/pglite';
import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/pglite';

import { createApp } from '../src/create-app.js';
import { schema } from '../src/db/schema.js';
import { ECONOMY } from '../src/v2/config.js';
import { CURRICULUM } from '../src/v2/curriculum.js';
import { grade, normalize } from '../src/v2/grading.js';
import { acte1 } from '../src/v2/lessons/acte1.js';
import { acte2 } from '../src/v2/lessons/acte2.js';
import { WRITTEN_LESSONS } from '../src/v2/lessons/index.js';

/** Les règles de jeu se testent sur un parcours réduit : seules « a ou à » et « présent en -er » sont publiées. */
const GAME_LESSONS = [...acte1, ...acte2];
import type { Exercise } from '../src/v2/types.js';

const ALL = new Map(WRITTEN_LESSONS.flatMap((l) => l.exercises).map((e) => [e.id, e]));

function goodAnswer(e: Exercise): string {
  if (e.type === 'qcm') return e.answer;
  if (e.type === 'reformulation') return e.model;
  return e.answers[0];
}

function setup() {
  const db = drizzle(new PGlite(), { schema });
  let now = new Date('2026-11-30T12:00:00Z');
  const app = createApp({
    db,
    authenticate: async (token) => (token.startsWith('user-') ? token : null),
    deleteIdentity: async () => {},
    now: () => now,
    random: () => 0.3,
    lessonsV2: GAME_LESSONS,
    isAdmin: async (id) => id === 'user-admin',
  });
  const call = async (path: string, init: { method?: string; token?: string; body?: unknown } = {}) => {
    const res = await app.request(path, {
      method: init.method ?? 'GET',
      headers: { 'content-type': 'application/json', ...(init.token === undefined ? { authorization: 'Bearer user-a' } : init.token ? { authorization: `Bearer ${init.token}` } : {}) },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
    return { status: res.status, body: (await res.json()) as any };
  };
  const nextDay = (n = 1) => (now = new Date(now.getTime() + n * 86_400_000));
  /** Joue une séance complète ; `wrong` liste les numéros d'exercice (0, 1…) à rater. */
  const play = async (input: Record<string, unknown>, wrong: number[] = [], token = 'user-a') => {
    const started = await call('/v2/sessions', { method: 'POST', body: input, token });
    assert.equal(started.status, 200, JSON.stringify(started.body));
    const replies = [];
    for (const [i, ex] of started.body.exercises.entries()) {
      const answer = wrong.includes(i) ? 'réponse fausse' : goodAnswer(ALL.get(ex.id)!);
      const r = await call(`/v2/sessions/${started.body.sessionId}/answers`, { method: 'POST', body: { exerciseId: ex.id, answer }, token });
      assert.equal(r.status, 200, JSON.stringify(r.body));
      replies.push(r.body);
    }
    const done = await call(`/v2/sessions/${started.body.sessionId}/complete`, { method: 'POST', token });
    assert.equal(done.status, 200, JSON.stringify(done.body));
    return { started: started.body, replies, done: done.body };
  };
  return { db, call, play, nextDay };
}

test('les routes v2 exigent une session', async () => {
  const { call } = setup();
  assert.equal((await call('/v2/me', { token: '' })).status, 401);
  assert.equal((await call('/v2/me', { token: 'intrus' })).status, 401);
});

test('état initial : énergie pleine, trois quêtes, aucune série', async () => {
  const { call } = setup();
  const { body } = await call('/v2/me');
  assert.equal(body.energy.value, 25);
  assert.equal(body.gems, 0);
  assert.equal(body.quests.length, 3);
  assert.equal(body.streak.count, 0);
  assert.equal(body.level.title, 'Apprenti');
});

test('le parcours débloque les scènes dans l’ordre et cache les réponses', async () => {
  const { call } = setup();
  const { body } = await call('/v2/catalog');
  assert.equal(body.acts.length, 8);
  const [act1, act2] = body.acts;
  assert.equal(act1.unlocked, true);
  assert.equal(act1.scenes.find((s: any) => s.id === 'a-ou-a').state, 'current');
  assert.equal(act1.scenes.find((s: any) => s.id === 'natures-de-mots').state, 'soon');
  assert.equal(act2.unlocked, false);
  assert.equal(act2.scenes.find((s: any) => s.id === 'present-er').state, 'locked');
  assert.equal((await call('/v2/lessons/present-er')).status, 403);
  assert.equal((await call('/v2/sessions', { method: 'POST', body: { kind: 'lesson', lessonId: 'present-er' } })).status, 403);

  const lesson = await call('/v2/lessons/a-ou-a');
  assert.equal(lesson.status, 200);
  assert.equal(lesson.body.exercises, undefined);
  const started = await call('/v2/sessions', { method: 'POST', body: { kind: 'lesson', lessonId: 'a-ou-a' } });
  for (const ex of started.body.exercises) {
    assert.equal(ex.answer, undefined);
    assert.equal(ex.answers, undefined);
    assert.equal(ex.model, undefined);
    assert.equal(ex.explanation, undefined);
  }
});

test('une leçon complète coûte 21 d’énergie et rapporte XP, gemmes et série', async () => {
  const { call, play } = setup();
  const { started, replies, done } = await play({ kind: 'lesson', lessonId: 'a-ou-a' });
  assert.equal(started.energy, 22);
  assert.equal(replies.at(-1).energy, 4);
  assert.ok(replies.every((r) => r.correct));
  assert.equal(done.outcome.xp, 60);
  assert.equal(done.outcome.gems, 15);
  assert.equal(done.outcome.streak, 1);
  assert.equal(done.outcome.percent, 100);
  assert.equal(done.state.energy.value, 4);
  assert.equal(done.state.streak.doneToday, true);

  const catalog = await call('/v2/catalog');
  assert.equal(catalog.body.acts[0].scenes.find((s: any) => s.id === 'a-ou-a').state, 'perfect');
  assert.equal(catalog.body.acts[0].challenge.state, 'ready');
});

test('sans énergie, on peut commencer une leçon mais pas la finir ; minuit recharge', async () => {
  const { call, play, nextDay } = setup();
  await play({ kind: 'lesson', lessonId: 'a-ou-a' });
  const started = await call('/v2/sessions', { method: 'POST', body: { kind: 'lesson', lessonId: 'a-ou-a' } });
  assert.equal(started.status, 200);
  assert.equal(started.body.energy, 1);
  const first = started.body.exercises[0];
  const refused = await call(`/v2/sessions/${started.body.sessionId}/answers`, { method: 'POST', body: { exerciseId: first.id, answer: 'a' } });
  assert.equal(refused.status, 402);
  assert.equal(refused.body.error, 'energy');
  assert.ok(refused.body.refillInSeconds > 0);
  nextDay();
  assert.equal((await call('/v2/me')).body.energy.value, 25);
});

test('dix bonnes réponses d’affilée rendent 5 d’énergie ; rejouer rapporte moitié moins d’XP', async () => {
  const { play, nextDay } = setup();
  await play({ kind: 'lesson', lessonId: 'a-ou-a' });
  nextDay();
  const { replies, done } = await play({ kind: 'lesson', lessonId: 'a-ou-a' });
  const bonus = replies.find((r) => r.comboBonus > 0);
  assert.ok(bonus, 'un bonus de combo est attendu');
  assert.equal(bonus.combo, 10);
  assert.equal(bonus.comboBonus, ECONOMY.energy.comboBonus);
  assert.equal(done.outcome.xp, 30);
  assert.equal(done.outcome.gems, 0);
  assert.equal(done.outcome.streak, 2);
});

test('les erreurs alimentent la mémoire et reviennent en révision le lendemain', async () => {
  const { call, play, nextDay } = setup();
  const { started } = await play({ kind: 'lesson', lessonId: 'a-ou-a' }, [1]);
  const failedId = started.exercises[1].id;
  const stats = await call('/v2/stats');
  assert.equal(stats.body.categories[0].category, 'Orthographe');
  assert.equal(stats.body.categories[0].total, 6);
  assert.equal(stats.body.categories[0].correct, 5);
  assert.equal(stats.body.weak[0].lessonId, 'a-ou-a');
  const planned = await call('/v2/reviews');
  assert.equal(planned.body.due.length, 0);
  assert.equal(planned.body.upcoming[0].lessonId, 'a-ou-a');
  assert.equal(planned.body.upcoming[0].inDays, 1);

  nextDay();
  assert.equal((await call('/v2/me')).body.reviews.due, 1);
  const due = await call('/v2/reviews');
  assert.equal(due.body.due[0].lessonId, 'a-ou-a');
  assert.equal(due.body.due[0].step, 0);
  const review = await play({ kind: 'review' });
  assert.equal(review.started.exercises[0].id, failedId);
  assert.equal(review.started.stepCost, 1);
  assert.equal(review.done.outcome.kind, 'review');
  assert.equal(review.done.outcome.xp, review.done.outcome.correct * ECONOMY.xp.reviewPerCorrect);
});

test('le défi d’acte réussi rapporte des gemmes, un coffre et débloque l’acte suivant', async () => {
  const { call, play, nextDay } = setup();
  assert.equal((await call('/v2/sessions', { method: 'POST', body: { kind: 'challenge', act: 1 } })).status, 403);
  await play({ kind: 'lesson', lessonId: 'a-ou-a' });
  nextDay();
  const { done } = await play({ kind: 'challenge', act: 1 });
  assert.equal(done.outcome.passed, true);
  assert.equal(done.outcome.gems, ECONOMY.gems.challengePassed);
  assert.ok(done.state.pendingRewards.some((r: any) => r.key === 'act:1'));
  const catalog = await call('/v2/catalog');
  assert.equal(catalog.body.acts[0].challenge.state, 'passed');
  assert.equal(catalog.body.acts[1].unlocked, true);
  assert.equal(catalog.body.acts[1].scenes.find((s: any) => s.id === 'present-er').state, 'current');

  const claimed = await call('/v2/claims/act:1', { method: 'POST' });
  assert.equal(claimed.status, 200);
  assert.equal(claimed.body.reward.gems, 60);
  assert.equal((await call('/v2/claims/act:1', { method: 'POST' })).status, 409);
});

test('les quêtes accomplies se récupèrent une seule fois', async () => {
  const { call, play } = setup();
  const { done } = await play({ kind: 'lesson', lessonId: 'a-ou-a' });
  const ready = done.state.quests.find((q: any) => q.value >= q.target);
  assert.ok(ready, 'au moins une quête du jour doit être accomplie après une leçon parfaite');
  const before = done.state.gems;
  const claimed = await call(`/v2/claims/${ready.key}`, { method: 'POST' });
  assert.equal(claimed.status, 200);
  assert.equal(claimed.body.state.gems, before + ready.reward.gems);
  assert.equal((await call(`/v2/claims/${ready.key}`, { method: 'POST' })).status, 409);
  assert.equal((await call('/v2/claims/quest:2020-01-01:0', { method: 'POST' })).status, 409);
});

test('boutique : gel de série, recharge, refus faute de gemmes', async () => {
  const { db, call } = setup();
  await call('/v2/me');
  assert.equal((await call('/v2/shop/freeze', { method: 'POST' })).body.error, 'gems');
  await db.execute(sql`update players set gems = 1000, energy = 5 where id = 'user-a'`);
  const freeze = await call('/v2/shop/freeze', { method: 'POST' });
  assert.equal(freeze.body.freezes.count, 1);
  assert.equal(freeze.body.gems, 800);
  const energy = await call('/v2/shop/energy_full', { method: 'POST' });
  assert.equal(energy.body.energy.value, 25);
  assert.equal(energy.body.gems, 450);
  assert.equal((await call('/v2/shop/energy_10', { method: 'POST' })).body.error, 'energy_full');
  assert.equal((await call('/v2/shop/inconnu', { method: 'POST' })).status, 404);
  assert.equal((await call('/v2/energy/ad', { method: 'POST' })).body.error, 'ads_disabled');
});

test('un gel protège la série un jour d’absence', async () => {
  const { db, call, play, nextDay } = setup();
  await play({ kind: 'lesson', lessonId: 'a-ou-a' });
  await db.execute(sql`update players set freezes = 1 where id = 'user-a'`);
  nextDay(2);
  const { body } = await call('/v2/me');
  assert.equal(body.streak.count, 1);
  assert.equal(body.freezes.count, 0);
  assert.equal(body.streak.days.at(-2).kind, 'freeze');
  const { done } = await play({ kind: 'lesson', lessonId: 'a-ou-a' });
  assert.equal(done.outcome.streak, 2);

  nextDay(3);
  assert.equal((await call('/v2/me')).body.streak.count, 0);
});

test('la ligue regroupe les joueurs de la semaine et les classe par XP', async () => {
  const { call, play } = setup();
  await call('/v2/me', { method: 'PATCH', body: { name: 'Hermann Richy' } });
  await play({ kind: 'lesson', lessonId: 'a-ou-a' });
  await call('/v2/me', { method: 'PATCH', body: { name: 'Awa' }, token: 'user-b' });
  await play({ kind: 'lesson', lessonId: 'a-ou-a' }, [0, 1], 'user-b');
  const { body } = await call('/v2/league');
  assert.equal(body.tierName, 'Plume');
  assert.deepEqual(
    body.entries.map((e: any) => [e.rank, e.name, e.xp, e.me]),
    [
      [1, 'Hermann R.', 60, true],
      [2, 'Awa', 40, false],
    ],
  );
});

test('le profil valide le fuseau horaire et la suppression efface tout', async () => {
  const { call, play } = setup();
  assert.equal((await call('/v2/me', { method: 'PATCH', body: { timezone: 'Mars/Olympus' } })).status, 400);
  const patched = await call('/v2/me', { method: 'PATCH', body: { timezone: 'Africa/Porto-Novo', pace: 'express', onboarded: true } });
  assert.equal(patched.body.timezone, 'Africa/Porto-Novo');
  const express = await play({ kind: 'lesson', lessonId: 'a-ou-a' });
  assert.equal(express.started.exercises.length, ECONOMY.expressExercises);
  assert.equal((await call('/v2/me', { method: 'DELETE' })).status, 200);
  const fresh = await call('/v2/me');
  assert.equal(fresh.body.xp, 0);
  assert.equal(fresh.body.onboarded, false);
});

test('correction : tolérante sur la forme, stricte sur le fond', () => {
  assert.equal(normalize('  À  demain !  '), 'à demain');
  assert.equal(normalize('L’équipe'), "l'équipe");
  const conj = ALL.get('present-er:3')!;
  assert.equal(grade(conj, 'remercions').correct, true);
  assert.equal(grade(conj, 'Remercions.').correct, true);
  const withPerson = ALL.get('present-er:2')!;
  assert.equal(grade(withPerson, 'ils approuvent').correct, true);
  assert.equal(grade(withPerson, 'approuve').correct, false);
  const fix = ALL.get('present-er:4')!;
  assert.equal(grade(fix, 'on arrive dans dix minutes, tu nous attends').correct, true);

  const reform = ALL.get('present-er:6')!;
  assert.equal(grade(reform, 'Nous vous prions de vérifier le fichier.').correct, true);
  assert.equal(grade(reform, 'Nous vous prions de bien vouloir vérifier ce fichier.').correct, true);
  assert.equal(grade(reform, 'Nous vous prions de checker le fichier.').correct, false, 'mot interdit');
  assert.equal(grade(reform, 'nous vous').correct, false, 'trop court');
  assert.equal(grade(reform, 'Merci de regarder ce document rapidement svp.').correct, false, 'aucune tournure');
});

test('les leçons rédigées sont cohérentes avec le parcours et entre elles', () => {
  const scenes = new Map(CURRICULUM.flatMap((a) => a.scenes.map((s) => [s.id, { act: a.number, category: s.category }])));
  assert.equal(scenes.size, 72);
  for (const lesson of WRITTEN_LESSONS) {
    const scene = scenes.get(lesson.id);
    assert.ok(scene, `${lesson.id} absent du parcours`);
    assert.equal(lesson.act, scene.act, lesson.id);
    assert.equal(lesson.category, scene.category, lesson.id);
    assert.equal(lesson.exercises.length, 6, lesson.id);
    assert.equal(new Set(lesson.exercises.map((e) => e.id)).size, 6, lesson.id);
    for (const e of lesson.exercises) {
      assert.ok(e.id.startsWith(`${lesson.id}:`), e.id);
      if (e.type !== 'correction' && e.type !== 'reformulation') assert.equal(e.sentence.split('___').length, 2, `${e.id} : emplacement`);
      if (e.type === 'qcm') assert.ok(e.options.includes(e.answer), e.id);
      assert.equal(grade(e, goodAnswer(e)).correct, true, `${e.id} : la bonne réponse doit être acceptée`);
      if (e.type === 'correction') assert.equal(grade(e, e.sentence).correct, false, `${e.id} : la phrase fautive doit être refusée`);
    }
  }
});

test('règles de jeu : quêtes, révisions espacées, montées et descentes de ligue', async () => {
  const { questsFor, nextReviewBox, leagueMove, levelOf } = await import('../src/v2/game.js');
  for (const day of ['2026-11-30', '2026-12-01', '2027-02-14']) {
    const quests = questsFor(day);
    assert.equal(quests.length, 3);
    assert.equal(new Set(quests.map((q) => q.kind)).size, 3, day);
  }
  assert.deepEqual(nextReviewBox(0, false), { box: 0, inDays: 1, mastered: false });
  assert.deepEqual(nextReviewBox(0, true), { box: 1, inDays: 3, mastered: false });
  assert.equal(nextReviewBox(4, true).mastered, true);
  assert.equal(leagueMove(1, 30, 200, 0, 4), 1, 'le premier monte');
  assert.equal(leagueMove(1, 30, 200, 4, 4), 4, 'pas au-delà de l’Académie');
  assert.equal(leagueMove(29, 30, 50, 2, 4), 1, 'les derniers descendent');
  assert.equal(leagueMove(2, 4, 0, 1, 4), 0, 'zéro XP fait descendre');
  assert.equal(leagueMove(4, 5, 30, 1, 4), 1, 'petit groupe : pas de relégation');
  assert.equal(levelOf(0).title, 'Apprenti');
  assert.equal(levelOf(3200).title, 'Académicien');
  assert.equal(levelOf(3200).needed, null);
});

test('administration : réservée aux admins, modification bloc par bloc, statut et retour à l’original', async () => {
  const { call, play } = setup();
  assert.equal((await call('/v2/admin/me')).body.admin, false);
  assert.equal((await call('/v2/admin/lessons')).status, 403);
  assert.equal((await call('/v2/admin/me', { token: 'user-admin' })).body.admin, true);

  await play({ kind: 'lesson', lessonId: 'a-ou-a' }, [0]);
  const list = await call('/v2/admin/lessons', { token: 'user-admin' });
  assert.equal(list.status, 200);
  assert.equal(list.body.acts.length, 8);
  const row = list.body.acts[0].lessons.find((l: any) => l.id === 'a-ou-a');
  assert.equal(row.status, 'published');
  assert.equal(row.answers, 6);
  assert.equal(list.body.acts[0].lessons.find((l: any) => l.id === 'natures-de-mots').status, 'missing');

  const detail = await call('/v2/admin/lessons/a-ou-a', { token: 'user-admin' });
  assert.equal(detail.body.lesson.exercises[0].answer, 'a');
  assert.equal(detail.body.stats.exercises.length, 6);

  const edited = { ...detail.body.lesson, tip: 'Remplacez par « avait » : si ça marche, pas d’accent.' };
  const saved = await call('/v2/admin/lessons/a-ou-a', { method: 'PUT', token: 'user-admin', body: edited });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  assert.equal(saved.body.edited, true);
  assert.equal((await call('/v2/lessons/a-ou-a')).body.tip, edited.tip);

  const broken = { ...edited, exercises: edited.exercises.map((e: any, i: number) => (i === 0 ? { ...e, answer: 'absente' } : e)) };
  const refused = await call('/v2/admin/lessons/a-ou-a', { method: 'PUT', token: 'user-admin', body: broken });
  assert.equal(refused.status, 400);
  assert.ok(refused.body.problems[0].includes('Exercice 1'));

  assert.equal((await call('/v2/admin/lessons/a-ou-a/status', { method: 'PATCH', token: 'user-admin', body: { status: 'draft' } })).body.status, 'draft');
  assert.equal((await call('/v2/lessons/a-ou-a')).status, 404);
  await call('/v2/admin/lessons/a-ou-a/status', { method: 'PATCH', token: 'user-admin', body: { status: 'published' } });

  const reset = await call('/v2/admin/lessons/a-ou-a/reset', { method: 'POST', token: 'user-admin' });
  assert.equal(reset.body.edited, false);
  assert.notEqual(reset.body.lesson.tip, edited.tip);
});
