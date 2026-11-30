import { eq, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';

import { CURRICULUM, findScene } from './curriculum.js';
import { grade } from './grading.js';
import type { Db } from './migrate.js';
import { v2Lessons } from './schema.js';
import type { Lesson } from './types.js';

export const STATUSES = ['draft', 'review', 'validated', 'published'] as const;
export type LessonStatus = (typeof STATUSES)[number];

type Env = { Variables: { userId: string } };

const text = z.string().trim().min(1).max(4000);
const short = z.string().trim().min(1).max(300);
const base = { id: z.string(), situation: z.string().trim().max(120).optional(), explanation: text, strictCase: z.boolean().optional() };

const exercise = z.discriminatedUnion('type', [
  z.object({ ...base, type: z.literal('qcm'), sentence: short, options: z.array(short).min(2).max(6), answer: short }),
  z.object({ ...base, type: z.literal('trous'), sentence: short, hint: short, answers: z.array(short).min(1).max(6) }),
  z.object({ ...base, type: z.literal('correction'), sentence: short, answers: z.array(short).min(1).max(6) }),
  z.object({ ...base, type: z.literal('conjugaison'), sentence: short, verb: short, tense: short, person: short, answers: z.array(short).min(1).max(6) }),
  z.object({
    ...base,
    type: z.literal('reformulation'),
    sentence: short,
    keywords: z.array(short).min(1).max(8),
    forbidden: z.array(short).max(8),
    model: short,
  }),
]);

const lessonSchema = z.object({
  id: z.string(),
  act: z.number().int(),
  category: z.enum(['Grammaire', 'Conjugaison', 'Orthographe']),
  minutes: z.number().int().min(1).max(15),
  title: z.object({ lead: z.string().trim().max(80), main: short }),
  hook: z.object({ label: short, quote: short, comment: text }),
  rule: text,
  why: text,
  table: z
    .object({
      title: short,
      rows: z.array(z.object({ person: z.string().max(60), stem: z.string().max(60), ending: z.string().max(60), note: z.string().max(60).optional() })).min(1).max(10),
    })
    .optional(),
  examples: z.array(z.object({ sentence: short, note: text, ok: z.boolean() })).min(1).max(8),
  pitfalls: z.array(text).min(1).max(8),
  tip: text,
  deeper: z.object({ title: short, source: z.string().trim().max(120).optional(), body: text }),
  exercises: z.array(exercise).min(3).max(10),
});

/** Contrôles de cohérence qu'un schéma ne peut pas exprimer : emplacements, réponses, modèle. */
export function lessonProblems(lesson: Lesson): string[] {
  const problems: string[] = [];
  lesson.exercises.forEach((e, i) => {
    const n = `Exercice ${i + 1}`;
    const blanks = e.sentence.split('___').length - 1;
    if ((e.type === 'qcm' || e.type === 'trous' || e.type === 'conjugaison') && blanks !== 1) problems.push(`${n} : la phrase doit contenir un seul « ___ ».`);
    if (e.type === 'qcm' && !e.options.includes(e.answer)) problems.push(`${n} : la bonne réponse doit figurer parmi les options.`);
    if (e.type === 'qcm' && new Set(e.options).size !== e.options.length) problems.push(`${n} : deux options sont identiques.`);
    if (e.type === 'reformulation' && !grade(e, e.model).correct) problems.push(`${n} : le modèle doit contenir au moins deux tournures et aucun mot interdit.`);
  });
  return problems;
}

export type AdminDeps = {
  db: Db;
  isAdmin: (userId: string) => Promise<boolean>;
  /** Leçons d'origine (code), pour annuler les modifications. */
  source: Lesson[];
};

function rowsOf<T>(result: unknown): T[] {
  return (Array.isArray(result) ? result : (result as { rows: T[] }).rows) as T[];
}

const rate = (correct: number, total: number) => (total ? Math.round((correct / total) * 100) : 0);

/** Espace d'administration du contenu, réservé aux comptes admin. */
export function createAdmin({ db, isAdmin, source }: AdminDeps) {
  const app = new Hono<Env>();

  app.get('/me', async (c) => c.json({ admin: await isAdmin(c.get('userId')) }));

  app.use('*', async (c, next) => {
    if (!(await isAdmin(c.get('userId')))) return c.json({ error: 'forbidden' }, 403);
    await next();
  });

  app.get('/lessons', async (c) => {
    const rows = await db.select().from(v2Lessons);
    const byId = new Map(rows.map((r) => [r.id, r]));
    const stats = rowsOf<{ lesson_id: string; total: number; correct: number }>(
      await db.execute(sql`select lesson_id, count(*)::int as total, count(*) filter (where correct)::int as correct from answers group by lesson_id`),
    );
    const statsById = new Map(stats.map((s) => [s.lesson_id, s]));
    const counts = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<LessonStatus, number>;
    const acts = CURRICULUM.map((act) => ({
      number: act.number,
      name: act.name,
      lessons: act.scenes.map((scene, i) => {
        const row = byId.get(scene.id);
        const s = statsById.get(scene.id);
        const status = (row?.status ?? 'missing') as LessonStatus | 'missing';
        if (status !== 'missing') counts[status] += 1;
        return {
          id: scene.id,
          number: i + 1,
          category: scene.category,
          title: row ? `${row.data.title.lead} ${row.data.title.main}`.trim() : `${scene.lead} ${scene.main}`,
          status,
          edited: row?.edited ?? false,
          updatedAt: row?.updatedAt ?? null,
          answers: s?.total ?? 0,
          rate: rate(s?.correct ?? 0, s?.total ?? 0),
        };
      }),
    }));
    const [{ players: playerCount }] = rowsOf<{ players: number }>(await db.execute(sql`select count(*)::int as players from players`));
    const [{ total, correct }] = rowsOf<{ total: number; correct: number }>(
      await db.execute(sql`select count(*)::int as total, count(*) filter (where correct)::int as correct from answers`),
    );
    return c.json({ acts, counts, totals: { players: playerCount, answers: total, rate: rate(correct, total) } });
  });

  app.get('/lessons/:id', async (c) => {
    const id = c.req.param('id');
    const [row] = await db.select().from(v2Lessons).where(eq(v2Lessons.id, id));
    if (!row) return c.json({ error: 'not_found' }, 404);
    const perExercise = rowsOf<{ exercise_id: string; total: number; correct: number }>(
      await db.execute(sql`select exercise_id, count(*)::int as total, count(*) filter (where correct)::int as correct
        from answers where lesson_id = ${id} group by exercise_id`),
    );
    const wrong = rowsOf<{ exercise_id: string; given: string; n: number }>(
      await db.execute(sql`select exercise_id, given, count(*)::int as n from answers
        where lesson_id = ${id} and not correct group by exercise_id, given order by n desc limit 30`),
    );
    const total = perExercise.reduce((a, e) => a + e.total, 0);
    const correct = perExercise.reduce((a, e) => a + e.correct, 0);
    return c.json({
      lesson: row.data,
      status: row.status,
      edited: row.edited,
      updatedAt: row.updatedAt,
      hasSource: source.some((l) => l.id === id),
      stats: {
        answers: total,
        rate: rate(correct, total),
        exercises: row.data.exercises.map((e) => {
          const s = perExercise.find((p) => p.exercise_id === e.id);
          return {
            id: e.id,
            answers: s?.total ?? 0,
            rate: rate(s?.correct ?? 0, s?.total ?? 0),
            frequentMistakes: wrong.filter((w) => w.exercise_id === e.id).slice(0, 3).map((w) => ({ given: w.given, count: w.n })),
          };
        }),
      },
    });
  });

  app.put('/lessons/:id', async (c) => {
    const id = c.req.param('id');
    const found = findScene(id);
    if (!found) return c.json({ error: 'not_found' }, 404);
    const parsed = lessonSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: 'invalid', problems: parsed.error.issues.map((i) => `${i.path.join('.')} : ${i.message}`) }, 400);
    // Identifiants, acte et catégorie restent ceux du programme.
    const lesson: Lesson = {
      ...(parsed.data as Lesson),
      id,
      act: found.act.number,
      category: found.scene.category,
      exercises: (parsed.data.exercises as Lesson['exercises']).map((e, i) => ({ ...e, id: `${id}:${i + 1}` })),
    };
    const problems = lessonProblems(lesson);
    if (problems.length > 0) return c.json({ error: 'invalid', problems }, 400);
    await db
      .insert(v2Lessons)
      .values({ id, act: lesson.act, status: 'draft', edited: true, data: lesson })
      .onConflictDoUpdate({ target: v2Lessons.id, set: { data: lesson, edited: true, updatedAt: new Date() } });
    const [row] = await db.select().from(v2Lessons).where(eq(v2Lessons.id, id));
    return c.json({ lesson: row.data, status: row.status, edited: row.edited, updatedAt: row.updatedAt });
  });

  app.patch('/lessons/:id/status', async (c) => {
    const id = c.req.param('id');
    const parsed = z.object({ status: z.enum(STATUSES) }).safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: 'invalid' }, 400);
    const updated = await db
      .update(v2Lessons)
      .set({ status: parsed.data.status, updatedAt: new Date() })
      .where(eq(v2Lessons.id, id))
      .returning({ status: v2Lessons.status });
    if (updated.length === 0) return c.json({ error: 'not_found' }, 404);
    return c.json({ status: updated[0].status });
  });

  /** Revient à la version d'origine de la leçon ; l'import automatique la mettra ensuite à jour. */
  app.post('/lessons/:id/reset', async (c) => {
    const id = c.req.param('id');
    const original = source.find((l) => l.id === id);
    if (!original) return c.json({ error: 'not_found' }, 404);
    await db.update(v2Lessons).set({ data: original, edited: false, updatedAt: new Date() }).where(eq(v2Lessons.id, id));
    const [row] = await db.select().from(v2Lessons).where(eq(v2Lessons.id, id));
    return c.json({ lesson: row.data, status: row.status, edited: row.edited, updatedAt: row.updatedAt });
  });

  return app;
}
