import { Hono } from 'hono';
import { z } from 'zod';

import { createAdmin } from './admin.js';
import { WRITTEN_LESSONS } from './lessons/index.js';
import type { Db } from './migrate.js';
import { ensureV2 } from './migrate.js';
import { createService, deletePlayerData, GameError } from './service.js';
import { isValidTimeZone } from './time.js';
import { publicLesson, type Lesson } from './types.js';

export type V2Deps = {
  db: Db;
  authenticate: (token: string) => Promise<string | null>;
  deleteIdentity: (userId: string) => Promise<void>;
  /** Supprime les données de la première version de l'API. */
  deleteLegacy: (userId: string) => Promise<void>;
  now?: () => Date;
  random?: () => number;
  /** Pour les tests : leçons à importer à la place des leçons rédigées. */
  lessons?: Lesson[];
  /** Vrai pour les comptes autorisés à modifier le contenu. */
  isAdmin?: (userId: string) => Promise<boolean>;
};

type Env = { Variables: { userId: string } };

const profile = z
  .object({
    name: z.string().trim().max(80),
    timezone: z.string().refine(isValidTimeZone),
    onboarded: z.boolean(),
    reminderMinutes: z.number().int().min(0).max(1439),
    pace: z.enum(['express', 'complet']),
  })
  .partial();

const start = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('lesson'), lessonId: z.string().min(1) }),
  z.object({ kind: z.literal('review') }),
  z.object({ kind: z.literal('challenge'), act: z.number().int().min(1) }),
]);

const reply = z.object({ exerciseId: z.string().min(1), answer: z.string().max(500) });

export function createV2({ db, authenticate, deleteIdentity, deleteLegacy, now = () => new Date(), random = Math.random, lessons, isAdmin = async () => false }: V2Deps) {
  const app = new Hono<Env>();
  const service = createService(db, now, random);
  let ready: Promise<void> | null = null;

  app.use('*', async (c, next) => {
    ready ??= ensureV2(db, lessons, lessons ? `test-${lessons.length}` : undefined).catch((error) => {
      ready = null;
      throw error;
    });
    await ready;
    const header = c.req.header('authorization') ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    const userId = token ? await authenticate(token) : null;
    if (!userId) return c.json({ error: 'unauthenticated' }, 401);
    c.set('userId', userId);
    await next();
  });

  app.onError((error, c) => {
    if (error instanceof GameError) return c.json({ error: error.code, ...error.details }, error.status);
    console.error(error);
    return c.json({ error: 'internal' }, 500);
  });

  const body = async <T>(c: { req: { json: () => Promise<unknown> } }, schema: z.ZodType<T>): Promise<T> => {
    const parsed = schema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) throw new GameError(400, 'invalid_body');
    return parsed.data;
  };

  app.get('/me', async (c) => c.json(await service.state(c.get('userId'))));
  app.patch('/me', async (c) => c.json(await service.updateProfile(c.get('userId'), await body(c, profile))));
  app.delete('/me', async (c) => {
    const userId = c.get('userId');
    await deleteIdentity(userId);
    await deletePlayerData(db, userId);
    await deleteLegacy(userId);
    return c.json({ ok: true });
  });

  app.get('/catalog', async (c) => c.json({ acts: await service.catalog(c.get('userId')) }));
  app.get('/lessons/:id', async (c) => c.json(publicLesson(await service.lessonForUser(c.get('userId'), c.req.param('id')))));

  app.post('/sessions', async (c) => c.json(await service.startSession(c.get('userId'), await body(c, start))));
  app.post('/sessions/:id/answers', async (c) => {
    const input = await body(c, reply);
    return c.json(await service.answer(c.get('userId'), c.req.param('id'), input.exerciseId, input.answer));
  });
  app.post('/sessions/:id/complete', async (c) => c.json(await service.complete(c.get('userId'), c.req.param('id'))));

  app.post('/claims/:key', async (c) => c.json(await service.claim(c.get('userId'), c.req.param('key'))));
  app.post('/shop/:item', async (c) => c.json(await service.buy(c.get('userId'), c.req.param('item'))));
  app.post('/energy/ad', async (c) => c.json(await service.adReward(c.get('userId'))));

  app.get('/league', async (c) => c.json(await service.league(c.get('userId'))));
  app.get('/stats', async (c) => c.json(await service.stats(c.get('userId'))));
  app.route('/admin', createAdmin({ db, isAdmin, source: lessons ?? WRITTEN_LESSONS }));
  app.get('/reviews', async (c) => c.json(await service.reviews(c.get('userId'))));
  app.get('/expressions', async (c) => c.json({ expressions: await service.expressionsWithSaved(c.get('userId')) }));

  return app;
}
