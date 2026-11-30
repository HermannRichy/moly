import { createClerkClient, verifyToken } from '@clerk/backend';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { Hono } from 'hono';

import { createApp } from './create-app.js';
import { schema } from './db/schema.js';

type Inner = ReturnType<typeof createApp>;
let inner: Inner | null = null;

/** Construit l'application à la première requête, pour ne rien exiger des variables au chargement. */
function build(): Inner | string[] {
  const databaseUrl = process.env.DATABASE_URL;
  const secretKey = process.env.CLERK_SECRET_KEY;
  const missing = [!databaseUrl && 'DATABASE_URL', !secretKey && 'CLERK_SECRET_KEY'].filter((name): name is string => Boolean(name));
  if (!databaseUrl || !secretKey) return missing;
  const clerk = createClerkClient({ secretKey });
  // Admins : métadonnée publique Clerk { "role": "admin" }, ou liste ADMIN_USER_IDS. Résultat gardé 5 minutes.
  const listed = new Set((process.env.ADMIN_USER_IDS ?? '').split(',').map((id) => id.trim()).filter(Boolean));
  const cache = new Map<string, { admin: boolean; until: number }>();
  const isAdmin = async (userId: string) => {
    if (listed.has(userId)) return true;
    const hit = cache.get(userId);
    if (hit && hit.until > Date.now()) return hit.admin;
    try {
      const user = await clerk.users.getUser(userId);
      const admin = (user.publicMetadata as { role?: string } | undefined)?.role === 'admin';
      cache.set(userId, { admin, until: Date.now() + 5 * 60_000 });
      return admin;
    } catch {
      return false;
    }
  };
  return createApp({
    db: drizzle(neon(databaseUrl), { schema }),
    authenticate: async (token) => {
      try {
        const payload = await verifyToken(token, { secretKey });
        return payload.sub ?? null;
      } catch {
        return null;
      }
    },
    deleteIdentity: async (userId) => {
      await clerk.users.deleteUser(userId);
    },
    isAdmin,
  });
}

const app = new Hono();

app.all('*', (c) => {
  if (!inner) {
    const built = build();
    if (Array.isArray(built)) {
      return c.json({ error: "Configuration incomplète : variables d'environnement manquantes.", missing: built }, 500);
    }
    inner = built;
  }
  return inner.fetch(c.req.raw);
});

export default app;
