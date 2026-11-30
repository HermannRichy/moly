import { and, asc, desc, eq, inArray, lt, sql } from 'drizzle-orm';

import { expressions as expressionsTable, savedExpressions } from '../db/schema.js';
import { ACHIEVEMENTS, ACT_CHEST, ECONOMY, LEAGUES, QUEST_ENERGY_REWARD } from './config.js';
import { CURRICULUM, findScene } from './curriculum.js';
import { achievementTiers, leagueMove, levelOf, nextReviewBox, questsFor, shuffle } from './game.js';
import { grade } from './grading.js';
import type { Db } from './migrate.js';
import {
  actProgress,
  answers,
  claims,
  dailyStats,
  leagueEntries,
  lessonProgress,
  players,
  reviewItems,
  sessions,
  streakDays,
  v2Lessons,
} from './schema.js';
import { addDays, daysBetween, daysLeftInWeek, localDay, secondsToMidnight, weekStart } from './time.js';
import { type Exercise, type Lesson, publicExercise, publicLesson } from './types.js';

export type Player = typeof players.$inferSelect;
export type SessionKind = 'lesson' | 'review' | 'challenge';
type Reward = { gems: number; energy: number };

/** Erreur métier, traduite en réponse HTTP par les routes. */
export class GameError extends Error {
  constructor(
    public status: 400 | 402 | 403 | 404 | 409 | 503,
    public code: string,
    public details: Record<string, unknown> = {},
  ) {
    super(code);
  }
}

function rowsOf<T>(result: unknown): T[] {
  return (Array.isArray(result) ? result : (result as { rows: T[] }).rows) as T[];
}

export function createService(db: Db, now: () => Date, random: () => number = Math.random) {
  const MAX = ECONOMY.energy.max;

  // ---------- contenu ----------

  async function publishedLessons(): Promise<Map<string, Lesson>> {
    const rows = await db.select().from(v2Lessons).where(eq(v2Lessons.status, 'published'));
    return new Map(rows.map((row) => [row.id, row.data]));
  }

  function exerciseById(lessons: Map<string, Lesson>, exerciseId: string): { lesson: Lesson; exercise: Exercise } | null {
    const lesson = lessons.get(exerciseId.split(':')[0]);
    const exercise = lesson?.exercises.find((e) => e.id === exerciseId);
    return lesson && exercise ? { lesson, exercise } : null;
  }

  // ---------- joueur ----------

  /** Charge le joueur, recharge l'énergie au changement de jour et applique les gels de série. */
  async function loadPlayer(userId: string): Promise<{ player: Player; today: string }> {
    await db.insert(players).values({ id: userId }).onConflictDoNothing();
    const [p] = await db.select().from(players).where(eq(players.id, userId));
    const today = localDay(now(), p.timezone);
    const patch: Partial<Player> = {};

    if (p.energyDay !== today) {
      patch.energy = Math.max(p.energy, MAX);
      patch.energyDay = today;
    }

    if (p.lastLessonDay && p.streak > 0) {
      const gap = daysBetween(p.lastLessonDay, today);
      if (gap > 1) {
        const missed = gap - 1;
        if (p.freezes >= missed) {
          for (let i = 1; i <= missed; i++) {
            await db
              .insert(streakDays)
              .values({ userId, day: addDays(p.lastLessonDay, i), kind: 'freeze' })
              .onConflictDoNothing();
          }
          patch.freezes = p.freezes - missed;
          patch.lastLessonDay = addDays(today, -1);
        } else {
          patch.streak = 0;
        }
      }
    }

    if (Object.keys(patch).length === 0) return { player: p, today };
    const [updated] = await db.update(players).set(patch).where(eq(players.id, userId)).returning();
    return { player: updated, today };
  }

  async function today(userId: string) {
    const { today: day } = await loadPlayer(userId);
    return day;
  }

  async function bumpDaily(userId: string, day: string, inc: Partial<Record<'answered' | 'correct' | 'xp' | 'sessions' | 'perfect' | 'reviews' | 'ads', number>>, combo = 0) {
    await db.insert(dailyStats).values({ userId, day }).onConflictDoNothing();
    await db
      .update(dailyStats)
      .set({
        answered: sql`${dailyStats.answered} + ${inc.answered ?? 0}`,
        correct: sql`${dailyStats.correct} + ${inc.correct ?? 0}`,
        xp: sql`${dailyStats.xp} + ${inc.xp ?? 0}`,
        sessions: sql`${dailyStats.sessions} + ${inc.sessions ?? 0}`,
        perfect: sql`${dailyStats.perfect} + ${inc.perfect ?? 0}`,
        reviews: sql`${dailyStats.reviews} + ${inc.reviews ?? 0}`,
        ads: sql`${dailyStats.ads} + ${inc.ads ?? 0}`,
        bestCombo: sql`greatest(${dailyStats.bestCombo}, ${combo})`,
      })
      .where(and(eq(dailyStats.userId, userId), eq(dailyStats.day, day)));
  }

  /** Retire de l'énergie si le joueur en a assez ; renvoie le solde, ou null s'il en manque. */
  async function spendEnergy(player: Player, cost: number): Promise<number | null> {
    if (player.premium || cost === 0) return player.energy;
    const result = await db
      .update(players)
      .set({ energy: sql`${players.energy} - ${cost}` })
      .where(and(eq(players.id, player.id), sql`${players.energy} >= ${cost}`))
      .returning({ energy: players.energy });
    return result[0]?.energy ?? null;
  }

  function energyError(player: Player, needed: number) {
    return new GameError(402, 'energy', { needed, energy: player.energy, refillInSeconds: secondsToMidnight(now(), player.timezone) });
  }

  // ---------- parcours ----------

  async function catalog(userId: string) {
    const lessons = await publishedLessons();
    const progress = await db.select().from(lessonProgress).where(eq(lessonProgress.userId, userId));
    const done = new Map(progress.map((row) => [row.lessonId, row.perfect]));
    const acts = await db.select().from(actProgress).where(eq(actProgress.userId, userId));
    const passed = new Set(acts.filter((a) => a.passed).map((a) => a.act));
    const [p] = await db.select({ pace: players.pace }).from(players).where(eq(players.id, userId));
    const express = p?.pace === 'express';

    return CURRICULUM.map((act) => {
      const unlocked = act.number === 1 || passed.has(act.number - 1);
      let currentTaken = false;
      const scenes = act.scenes.map((scene, index) => {
        const lesson = lessons.get(scene.id);
        let state: 'soon' | 'done' | 'perfect' | 'current' | 'locked';
        if (!lesson) state = 'soon';
        else if (done.has(scene.id)) state = done.get(scene.id) ? 'perfect' : 'done';
        else if (unlocked && !currentTaken) {
          state = 'current';
          currentTaken = true;
        } else state = 'locked';
        const steps = lesson ? 1 + (express ? Math.min(ECONOMY.expressExercises, lesson.exercises.length) : lesson.exercises.length) : 0;
        return {
          id: scene.id,
          number: index + 1,
          category: scene.category,
          title: { lead: scene.lead, main: scene.main },
          minutes: lesson?.minutes ?? null,
          energyCost: steps * ECONOMY.energy.stepCost.lesson,
          state,
        };
      });
      const available = scenes.filter((scene) => scene.state !== 'soon');
      const allDone = available.length > 0 && available.every((scene) => scene.state === 'done' || scene.state === 'perfect');
      return {
        number: act.number,
        name: act.name,
        unlocked,
        challenge: {
          state: passed.has(act.number) ? 'passed' : unlocked && allDone ? 'ready' : 'locked',
          questions: ECONOMY.challenge.questions,
          passMark: ECONOMY.challenge.passMark,
          energyCost: ECONOMY.challenge.questions * ECONOMY.energy.stepCost.challenge,
        },
        scenes,
      };
    });
  }

  async function lessonForUser(userId: string, lessonId: string) {
    const acts = await catalog(userId);
    const scene = acts.flatMap((a) => a.scenes).find((s) => s.id === lessonId);
    if (!scene || scene.state === 'soon') throw new GameError(404, 'lesson_not_found');
    if (scene.state === 'locked') throw new GameError(403, 'lesson_locked');
    const lessons = await publishedLessons();
    return lessons.get(lessonId)!;
  }

  // ---------- séances ----------

  async function pickReviewExercises(userId: string, day: string, lessons: Map<string, Lesson>): Promise<string[]> {
    const { notions, perNotion } = ECONOMY.review;
    const due = await db
      .select()
      .from(reviewItems)
      .where(and(eq(reviewItems.userId, userId), sql`${reviewItems.dueDay} <= ${day}`))
      .orderBy(asc(reviewItems.dueDay))
      .limit(notions);
    let lessonIds = due.map((item) => item.lessonId).filter((id) => lessons.has(id));
    if (lessonIds.length === 0) {
      // Rien d'échu : on s'entraîne sur des leçons déjà terminées.
      const done = await db.select().from(lessonProgress).where(eq(lessonProgress.userId, userId));
      lessonIds = shuffle(done.map((row) => row.lessonId).filter((id) => lessons.has(id)), random).slice(0, notions);
    }
    if (lessonIds.length === 0) throw new GameError(404, 'nothing_to_review');

    const wrong = await db
      .select({ exerciseId: answers.exerciseId })
      .from(answers)
      .where(and(eq(answers.userId, userId), eq(answers.correct, false), inArray(answers.lessonId, lessonIds)))
      .orderBy(desc(answers.createdAt));
    const picked: string[] = [];
    for (const id of lessonIds) {
      const lesson = lessons.get(id)!;
      const failed = [...new Set(wrong.map((w) => w.exerciseId).filter((e) => e.startsWith(`${id}:`)))];
      const others = shuffle(lesson.exercises.map((e) => e.id).filter((e) => !failed.includes(e)), random);
      picked.push(...[...failed, ...others].slice(0, perNotion));
    }
    return picked;
  }

  async function startSession(userId: string, input: { kind: SessionKind; lessonId?: string; act?: number }) {
    const { player, today: day } = await loadPlayer(userId);
    const lessons = await publishedLessons();
    const stepCost = ECONOMY.energy.stepCost[input.kind];
    let exerciseIds: string[];
    let lessonId: string | null = null;
    let act: number | null = null;
    let lesson: Lesson | null = null;

    if (input.kind === 'lesson') {
      if (!input.lessonId) throw new GameError(400, 'lesson_required');
      lesson = await lessonForUser(userId, input.lessonId);
      lessonId = lesson.id;
      const ids = lesson.exercises.map((e) => e.id);
      exerciseIds =
        player.pace === 'express'
          ? shuffle(ids, random)
              .slice(0, ECONOMY.expressExercises)
              .sort((a, b) => ids.indexOf(a) - ids.indexOf(b))
          : ids;
    } else if (input.kind === 'review') {
      exerciseIds = await pickReviewExercises(userId, day, lessons);
    } else {
      if (!input.act) throw new GameError(400, 'act_required');
      const acts = await catalog(userId);
      const target = acts.find((a) => a.number === input.act);
      if (!target) throw new GameError(404, 'act_not_found');
      if (target.challenge.state === 'locked') throw new GameError(403, 'challenge_locked');
      act = target.number;
      const pool = target.scenes.flatMap((s) => lessons.get(s.id)?.exercises.map((e) => e.id) ?? []);
      exerciseIds = shuffle(pool, random).slice(0, ECONOMY.challenge.questions);
    }

    // La lecture de la règle compte pour une étape ; les autres séances paient à la première réponse.
    const upfront = input.kind === 'lesson' ? stepCost : 0;
    const needed = input.kind === 'lesson' ? stepCost * (exerciseIds.length + 1) : stepCost * exerciseIds.length;
    if (!player.premium && player.energy < Math.max(upfront, stepCost)) throw energyError(player, needed);
    const energy = await spendEnergy(player, upfront);
    if (energy === null) throw energyError(player, needed);

    const id = crypto.randomUUID();
    await db.insert(sessions).values({ id, userId, kind: input.kind, lessonId, act, exerciseIds });
    return {
      sessionId: id,
      kind: input.kind,
      lesson: lesson ? publicLesson(lesson) : null,
      exercises: exerciseIds.map((eid) => {
        const found = exerciseById(lessons, eid)!;
        return { ...publicExercise(found.exercise), lessonId: found.lesson.id };
      }),
      stepCost,
      energyNeeded: needed,
      energy: player.premium ? MAX : energy,
    };
  }

  async function ownSession(userId: string, sessionId: string) {
    const [session] = await db.select().from(sessions).where(and(eq(sessions.id, sessionId), eq(sessions.userId, userId)));
    if (!session) throw new GameError(404, 'session_not_found');
    if (session.completed) throw new GameError(409, 'session_completed');
    return session;
  }

  async function answer(userId: string, sessionId: string, exerciseId: string, given: string) {
    const session = await ownSession(userId, sessionId);
    if (!session.exerciseIds.includes(exerciseId)) throw new GameError(400, 'exercise_not_in_session');
    const lessons = await publishedLessons();
    const found = exerciseById(lessons, exerciseId);
    if (!found) throw new GameError(404, 'exercise_not_found');

    const { player, today: day } = await loadPlayer(userId);
    const cost = ECONOMY.energy.stepCost[session.kind as SessionKind];
    const after = await spendEnergy(player, cost);
    if (after === null) throw energyError(player, cost);

    const result = grade(found.exercise, given);
    const inserted = await db
      .insert(answers)
      .values({
        sessionId,
        userId,
        lessonId: found.lesson.id,
        exerciseId,
        category: found.lesson.category,
        correct: result.correct,
        given: given.slice(0, 500),
      })
      .onConflictDoNothing()
      .returning({ id: answers.id });
    if (inserted.length === 0) {
      if (!player.premium) await db.update(players).set({ energy: sql`${players.energy} + ${cost}` }).where(eq(players.id, userId));
      throw new GameError(409, 'already_answered');
    }

    const combo = result.correct ? player.combo + 1 : 0;
    const bonus = result.correct && combo % ECONOMY.energy.comboEvery === 0 ? ECONOMY.energy.comboBonus : 0;
    const [updated] = await db
      .update(players)
      .set({ combo, energy: bonus ? sql`least(${players.energy} + ${bonus}, ${MAX})` : sql`${players.energy}` })
      .where(eq(players.id, userId))
      .returning({ energy: players.energy });
    await bumpDaily(userId, day, { answered: 1, correct: result.correct ? 1 : 0 }, combo);

    return {
      correct: result.correct,
      expected: result.expected,
      explanation: found.exercise.explanation,
      energy: player.premium ? MAX : updated.energy,
      combo,
      comboBonus: bonus,
    };
  }

  async function complete(userId: string, sessionId: string) {
    const session = await ownSession(userId, sessionId);
    const given = await db.select().from(answers).where(eq(answers.sessionId, sessionId));
    if (given.length < session.exerciseIds.length) throw new GameError(409, 'session_unfinished', { answered: given.length, total: session.exerciseIds.length });
    const closed = await db
      .update(sessions)
      .set({ completed: true })
      .where(and(eq(sessions.id, sessionId), eq(sessions.completed, false)))
      .returning({ id: sessions.id });
    if (closed.length === 0) throw new GameError(409, 'session_completed');

    const { player, today: day } = await loadPlayer(userId);
    const total = given.length;
    const correct = given.filter((a) => a.correct).length;
    const perfect = correct === total;
    const kind = session.kind as SessionKind;
    let xp = 0;
    let gems = 0;
    let passed: boolean | null = null;

    if (kind === 'lesson' && session.lessonId) {
      const [before] = await db
        .select()
        .from(lessonProgress)
        .where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.lessonId, session.lessonId)));
      xp = Math.round(correct * ECONOMY.xp.perCorrect * (before ? ECONOMY.xp.replayFactor : 1));
      if (!before) gems = ECONOMY.gems.lessonFirst + (perfect ? ECONOMY.gems.perfectBonus : 0);
      await db
        .insert(lessonProgress)
        .values({ userId, lessonId: session.lessonId, perfect })
        .onConflictDoUpdate({
          target: [lessonProgress.userId, lessonProgress.lessonId],
          set: { perfect: sql`${lessonProgress.perfect} or ${perfect}`, attempts: sql`${lessonProgress.attempts} + 1` },
        });
      if (!perfect) {
        await db
          .insert(reviewItems)
          .values({ userId, lessonId: session.lessonId, box: 0, dueDay: addDays(day, ECONOMY.reviewIntervals[0]), lapses: 1 })
          .onConflictDoUpdate({
            target: [reviewItems.userId, reviewItems.lessonId],
            set: { box: 0, dueDay: addDays(day, ECONOMY.reviewIntervals[0]), lapses: sql`${reviewItems.lapses} + 1` },
          });
      }
    } else if (kind === 'review') {
      xp = correct * ECONOMY.xp.reviewPerCorrect;
      const byLesson = new Map<string, boolean>();
      for (const a of given) byLesson.set(a.lessonId, (byLesson.get(a.lessonId) ?? true) && a.correct);
      for (const [lessonId, ok] of byLesson) {
        const [item] = await db.select().from(reviewItems).where(and(eq(reviewItems.userId, userId), eq(reviewItems.lessonId, lessonId)));
        if (!item) {
          if (!ok) await db.insert(reviewItems).values({ userId, lessonId, box: 0, dueDay: addDays(day, ECONOMY.reviewIntervals[0]), lapses: 1 });
          continue;
        }
        const next = nextReviewBox(item.box, ok);
        if (next.mastered) {
          await db.delete(reviewItems).where(and(eq(reviewItems.userId, userId), eq(reviewItems.lessonId, lessonId)));
        } else {
          await db
            .update(reviewItems)
            .set({ box: next.box, dueDay: addDays(day, next.inDays), lapses: ok ? item.lapses : item.lapses + 1 })
            .where(and(eq(reviewItems.userId, userId), eq(reviewItems.lessonId, lessonId)));
        }
      }
    } else if (kind === 'challenge' && session.act) {
      xp = correct * ECONOMY.xp.challengePerCorrect;
      const mark = Math.ceil((ECONOMY.challenge.passMark / ECONOMY.challenge.questions) * total);
      passed = correct >= mark;
      const [before] = await db.select().from(actProgress).where(and(eq(actProgress.userId, userId), eq(actProgress.act, session.act)));
      if (passed && !before?.passed) gems = ECONOMY.gems.challengePassed;
      await db
        .insert(actProgress)
        .values({ userId, act: session.act, passed, best: correct })
        .onConflictDoUpdate({
          target: [actProgress.userId, actProgress.act],
          set: { passed: sql`${actProgress.passed} or ${passed}`, best: sql`greatest(${actProgress.best}, ${correct})` },
        });
    }

    const firstToday = player.lastLessonDay !== day;
    const streak = firstToday ? (player.lastLessonDay === addDays(day, -1) ? player.streak + 1 : 1) : Math.max(player.streak, 1);
    await db
      .insert(streakDays)
      .values({ userId, day, kind: 'lesson' })
      .onConflictDoUpdate({ target: [streakDays.userId, streakDays.day], set: { kind: 'lesson' } });

    const levelBefore = levelOf(player.xp);
    const levelAfter = levelOf(player.xp + xp);
    await db
      .update(players)
      .set({
        xp: sql`${players.xp} + ${xp}`,
        gems: sql`${players.gems} + ${gems}`,
        streak,
        bestStreak: sql`greatest(${players.bestStreak}, ${streak})`,
        lastLessonDay: day,
      })
      .where(eq(players.id, userId));
    await bumpDaily(userId, day, { xp, sessions: 1, perfect: kind === 'lesson' && perfect ? 1 : 0, reviews: kind === 'review' ? 1 : 0 });
    await addLeagueXp(userId, xp);

    return {
      outcome: {
        kind,
        correct,
        total,
        percent: total ? Math.round((correct / total) * 100) : 0,
        xp,
        gems,
        streak,
        streakExtended: firstToday,
        newLevel: levelAfter.level > levelBefore.level ? { level: levelAfter.level, title: levelAfter.title } : null,
        passed,
      },
      state: await state(userId),
    };
  }

  // ---------- récompenses ----------

  async function rewards(userId: string, player: Player, day: string) {
    const [stats] = await db.select().from(dailyStats).where(and(eq(dailyStats.userId, userId), eq(dailyStats.day, day)));
    const claimed = new Set((await db.select({ key: claims.key }).from(claims).where(eq(claims.userId, userId))).map((c) => c.key));
    const value = (kind: string) => {
      if (!stats) return 0;
      switch (kind) {
        case 'correct':
          return stats.correct;
        case 'perfect':
          return stats.perfect;
        case 'xp':
          return stats.xp;
        case 'lessons':
          return stats.sessions;
        case 'reviews':
          return stats.reviews;
        case 'combo':
          return stats.bestCombo;
        default:
          return 0;
      }
    };
    const quests = questsFor(day).map((q) => ({
      key: q.key,
      label: q.label,
      value: Math.min(value(q.kind), q.target),
      target: q.target,
      reward: { gems: q.gems, energy: QUEST_ENERGY_REWARD },
      claimed: claimed.has(q.key),
    }));

    const [{ correct: totalCorrect }] = rowsOf<{ correct: number }>(
      await db.execute(sql`select count(*)::int as correct from answers where user_id = ${userId} and correct`),
    );
    const [{ perfect: totalPerfect }] = rowsOf<{ perfect: number }>(
      await db.execute(sql`select count(*)::int as perfect from lesson_progress where user_id = ${userId} and perfect`),
    );
    const passedActs = (await db.select().from(actProgress).where(and(eq(actProgress.userId, userId), eq(actProgress.passed, true)))).map((a) => a.act);
    const progressOf = { streak: player.bestStreak, acts: passedActs.length, correct: totalCorrect, perfect: totalPerfect };

    const achievements = achievementTiers().map((a) => ({
      key: a.key,
      label: a.label,
      kind: a.kind,
      value: Math.min(progressOf[a.kind], a.target),
      target: a.target,
      reward: { gems: a.gems, energy: 0 },
      reached: progressOf[a.kind] >= a.target,
      claimed: claimed.has(a.key),
    }));

    const pending: { key: string; label: string; reward: Reward }[] = [];
    for (const q of quests) if (q.value >= q.target && !q.claimed) pending.push({ key: q.key, label: q.label, reward: q.reward });
    for (const a of achievements) if (a.reached && !a.claimed) pending.push({ key: a.key, label: a.label, reward: a.reward });
    const level = levelOf(player.xp).level;
    for (let n = 2; n <= level; n++) {
      const key = `level:${n}`;
      if (!claimed.has(key)) pending.push({ key, label: `Niveau ${n}`, reward: { gems: ECONOMY.gems.levelUp, energy: 0 } });
    }
    for (const act of passedActs) {
      const key = `act:${act}`;
      if (!claimed.has(key)) pending.push({ key, label: `Coffre de l’acte ${act}`, reward: { ...ACT_CHEST } });
    }
    return { quests, achievements, pending };
  }

  async function claim(userId: string, key: string) {
    const { player, today: day } = await loadPlayer(userId);
    const { pending } = await rewards(userId, player, day);
    const item = pending.find((p) => p.key === key);
    if (!item) throw new GameError(409, 'reward_unavailable');
    const inserted = await db.insert(claims).values({ userId, key }).onConflictDoNothing().returning({ key: claims.key });
    if (inserted.length === 0) throw new GameError(409, 'reward_unavailable');
    await db
      .update(players)
      .set({
        gems: sql`${players.gems} + ${item.reward.gems}`,
        energy: item.reward.energy ? sql`least(${players.energy} + ${item.reward.energy}, ${MAX})` : sql`${players.energy}`,
      })
      .where(eq(players.id, userId));
    return { reward: item.reward, state: await state(userId) };
  }

  // ---------- boutique ----------

  async function buy(userId: string, item: string) {
    const { player } = await loadPlayer(userId);
    const shop = ECONOMY.shop;
    if (item === 'freeze') {
      if (player.freezes >= ECONOMY.freezeMax) throw new GameError(409, 'freeze_max');
      const done = await db
        .update(players)
        .set({ gems: sql`${players.gems} - ${shop.freeze.price}`, freezes: sql`${players.freezes} + 1` })
        .where(and(eq(players.id, userId), sql`${players.gems} >= ${shop.freeze.price}`, sql`${players.freezes} < ${ECONOMY.freezeMax}`))
        .returning({ id: players.id });
      if (done.length === 0) throw new GameError(402, 'gems', { needed: shop.freeze.price, gems: player.gems });
    } else if (item === 'energy_10' || item === 'energy_full') {
      const offer = shop[item];
      if (player.energy >= MAX) throw new GameError(409, 'energy_full');
      const energy = offer.energy === 'full' ? sql`greatest(${players.energy}, ${MAX})` : sql`least(${players.energy} + ${offer.energy}, ${MAX})`;
      const done = await db
        .update(players)
        .set({ gems: sql`${players.gems} - ${offer.price}`, energy })
        .where(and(eq(players.id, userId), sql`${players.gems} >= ${offer.price}`))
        .returning({ id: players.id });
      if (done.length === 0) throw new GameError(402, 'gems', { needed: offer.price, gems: player.gems });
    } else {
      throw new GameError(404, 'item_not_found');
    }
    return state(userId);
  }

  /** Recharge par publicité : la logique est prête, désactivée tant que les pubs ne sont pas intégrées. */
  async function adReward(userId: string) {
    const ad = ECONOMY.energy.ad;
    if (!ad.enabled) throw new GameError(503, 'ads_disabled');
    const { today: day } = await loadPlayer(userId);
    const [stats] = await db.select().from(dailyStats).where(and(eq(dailyStats.userId, userId), eq(dailyStats.day, day)));
    if ((stats?.ads ?? 0) >= ad.perDay) throw new GameError(409, 'ads_limit');
    await db.update(players).set({ energy: sql`least(${players.energy} + ${ad.amount}, ${MAX})` }).where(eq(players.id, userId));
    await bumpDaily(userId, day, { ads: 1 });
    return state(userId);
  }

  // ---------- ligue ----------

  async function ensureLeagueEntry(userId: string) {
    const week = weekStart(now());
    const [existing] = await db.select().from(leagueEntries).where(and(eq(leagueEntries.userId, userId), eq(leagueEntries.week, week)));
    if (existing) return existing;

    let tier = 0;
    const [previous] = await db
      .select()
      .from(leagueEntries)
      .where(and(eq(leagueEntries.userId, userId), lt(leagueEntries.week, week)))
      .orderBy(desc(leagueEntries.week))
      .limit(1);
    if (previous) {
      const [{ above, size }] = rowsOf<{ above: number; size: number }>(
        await db.execute(sql`select count(*) filter (where xp > ${previous.xp})::int as above, count(*)::int as size
          from league_entries where week = ${previous.week} and cohort = ${previous.cohort}`),
      );
      tier = leagueMove(above + 1, size, previous.xp, previous.tier, LEAGUES.length - 1);
    }

    const open = rowsOf<{ cohort: number }>(
      await db.execute(sql`select cohort from league_entries where week = ${week} and tier = ${tier}
        group by cohort having count(*) < ${ECONOMY.league.cohortSize} order by cohort limit 1`),
    );
    let cohort = open[0]?.cohort;
    if (cohort === undefined) {
      const [{ next }] = rowsOf<{ next: number }>(
        await db.execute(sql`select coalesce(max(cohort), 0)::int + 1 as next from league_entries where week = ${week}`),
      );
      cohort = next;
    }
    await db.insert(leagueEntries).values({ userId, week, tier, cohort }).onConflictDoNothing();
    const [entry] = await db.select().from(leagueEntries).where(and(eq(leagueEntries.userId, userId), eq(leagueEntries.week, week)));
    return entry;
  }

  async function addLeagueXp(userId: string, xp: number) {
    if (xp <= 0) return;
    const entry = await ensureLeagueEntry(userId);
    await db
      .update(leagueEntries)
      .set({ xp: sql`${leagueEntries.xp} + ${xp}` })
      .where(and(eq(leagueEntries.userId, userId), eq(leagueEntries.week, entry.week)));
  }

  async function league(userId: string) {
    await loadPlayer(userId);
    const entry = await ensureLeagueEntry(userId);
    const rows = rowsOf<{ user_id: string; xp: number; name: string }>(
      await db.execute(sql`select e.user_id, e.xp, coalesce(p.name, '') as name from league_entries e
        left join players p on p.id = e.user_id where e.week = ${entry.week} and e.cohort = ${entry.cohort}
        order by e.xp desc, e.user_id`),
    );
    const display = (name: string) => {
      const [first, ...rest] = name.trim().split(/\s+/);
      if (!first) return 'Anonyme';
      return rest.length ? `${first} ${rest[rest.length - 1][0]}.` : first;
    };
    return {
      tier: entry.tier,
      tierName: LEAGUES[entry.tier],
      tiers: LEAGUES,
      daysLeft: daysLeftInWeek(now()),
      promote: ECONOMY.league.promote,
      relegate: rows.length >= ECONOMY.league.minSizeToRelegate ? ECONOMY.league.relegate : 0,
      entries: rows.map((row, index) => ({ rank: index + 1, name: display(row.name), xp: row.xp, me: row.user_id === userId })),
    };
  }

  // ---------- état, statistiques, profil ----------

  async function state(userId: string) {
    const { player, today: day } = await loadPlayer(userId);
    const { quests, pending } = await rewards(userId, player, day);
    const week = await db
      .select()
      .from(streakDays)
      .where(and(eq(streakDays.userId, userId), sql`${streakDays.day} > ${addDays(day, -7)}`));
    const kinds = new Map(week.map((d) => [d.day, d.kind]));
    const saved = await db.select({ id: savedExpressions.expressionId }).from(savedExpressions).where(eq(savedExpressions.userId, userId));
    const streakAlive = player.lastLessonDay === day || player.lastLessonDay === addDays(day, -1);
    const [{ due }] = rowsOf<{ due: number }>(
      await db.execute(sql`select count(*)::int as due from review_items where user_id = ${userId} and due_day <= ${day}`),
    );
    return {
      name: player.name,
      onboarded: player.onboarded,
      reminderMinutes: player.reminderMinutes,
      pace: player.pace,
      timezone: player.timezone,
      today: day,
      energy: {
        value: player.premium ? MAX : player.energy,
        max: MAX,
        premium: player.premium,
        refillInSeconds: secondsToMidnight(now(), player.timezone),
        stepCost: ECONOMY.energy.stepCost,
        comboEvery: ECONOMY.energy.comboEvery,
        combo: player.combo,
      },
      gems: player.gems,
      freezes: { count: player.freezes, max: ECONOMY.freezeMax },
      streak: {
        count: streakAlive ? player.streak : 0,
        best: player.bestStreak,
        doneToday: player.lastLessonDay === day,
        days: Array.from({ length: 7 }, (_, i) => {
          const d = addDays(day, i - 6);
          return { day: d, kind: kinds.get(d) ?? null };
        }),
      },
      xp: player.xp,
      level: levelOf(player.xp),
      quests,
      pendingRewards: pending,
      savedExpressions: saved.map((s) => s.id),
      reviews: { due },
      shop: {
        energy_10: ECONOMY.shop.energy_10.price,
        energy_full: ECONOMY.shop.energy_full.price,
        freeze: ECONOMY.shop.freeze.price,
        adsEnabled: ECONOMY.energy.ad.enabled,
      },
    };
  }

  async function updateProfile(userId: string, patch: Partial<Pick<Player, 'name' | 'timezone' | 'onboarded' | 'reminderMinutes' | 'pace'>>) {
    await loadPlayer(userId);
    if (Object.keys(patch).length > 0) await db.update(players).set(patch).where(eq(players.id, userId));
    return state(userId);
  }

  async function stats(userId: string) {
    const byCategory = rowsOf<{ category: string; total: number; correct: number }>(
      await db.execute(sql`select category, count(*)::int as total, count(*) filter (where correct)::int as correct
        from answers where user_id = ${userId} group by category order by category`),
    );
    const weak = rowsOf<{ lesson_id: string; total: number; correct: number }>(
      await db.execute(sql`select lesson_id, count(*)::int as total, count(*) filter (where correct)::int as correct
        from answers where user_id = ${userId} group by lesson_id having count(*) >= 3
        order by count(*) filter (where correct)::float / count(*) asc, count(*) desc limit 5`),
    );
    const { achievements } = await (async () => {
      const { player, today: day } = await loadPlayer(userId);
      return rewards(userId, player, day);
    })();
    return {
      categories: byCategory.map((row) => ({ ...row, rate: row.total ? Math.round((row.correct / row.total) * 100) : 0 })),
      weak: weak
        .filter((row) => row.correct < row.total)
        .map((row) => {
          const found = findScene(row.lesson_id);
          return {
            lessonId: row.lesson_id,
            title: found ? `${found.scene.lead} ${found.scene.main}` : row.lesson_id,
            rate: Math.round((row.correct / row.total) * 100),
          };
        }),
      achievements,
    };
  }

  /** Planning de révision espacée : notions du jour et à venir, avec leur étape (J+1, J+3…). */
  async function reviews(userId: string) {
    const { today: day } = await loadPlayer(userId);
    const items = await db.select().from(reviewItems).where(eq(reviewItems.userId, userId)).orderBy(asc(reviewItems.dueDay));
    const steps = ECONOMY.reviewIntervals;
    const list = items.map((item) => {
      const found = findScene(item.lessonId);
      return {
        lessonId: item.lessonId,
        title: found ? `${found.scene.lead} ${found.scene.main}` : item.lessonId,
        category: found?.scene.category ?? 'Grammaire',
        dueDay: item.dueDay,
        inDays: Math.max(0, daysBetween(day, item.dueDay)),
        step: Math.min(item.box, steps.length - 1),
        lapses: item.lapses,
      };
    });
    return {
      today: day,
      steps,
      due: list.filter((i) => i.dueDay <= day),
      upcoming: list.filter((i) => i.dueDay > day),
      perSession: ECONOMY.review.notions,
    };
  }

  async function expressionsWithSaved(userId: string) {
    const rows = await db.select().from(expressionsTable).orderBy(asc(expressionsTable.position));
    const saved = new Set(
      (await db.select({ id: savedExpressions.expressionId }).from(savedExpressions).where(eq(savedExpressions.userId, userId))).map((s) => s.id),
    );
    return rows.map((row) => ({ ...row.data, saved: saved.has(row.id) }));
  }

  return {
    state,
    catalog,
    lessonForUser,
    startSession,
    answer,
    complete,
    claim,
    buy,
    adReward,
    league,
    stats,
    reviews,
    updateProfile,
    expressionsWithSaved,
    today,
  };
}

/** Efface toutes les données de jeu d'un utilisateur. */
export async function deletePlayerData(db: Db, userId: string) {
  for (const table of [answers, sessions, reviewItems, lessonProgress, actProgress, dailyStats, streakDays, claims, leagueEntries]) {
    await db.delete(table).where(eq(table.userId, userId));
  }
  await db.delete(players).where(eq(players.id, userId));
}

export { ACHIEVEMENTS };
