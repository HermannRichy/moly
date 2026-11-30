# MOLY

Rappels quotidiens de grammaire, de conjugaison et d'orthographe, et expressions pour un français soutenu.

## Structure

- `apps/mobile` : application Expo (Expo Router, TypeScript), compatible Expo Go. Connexion avec Clerk.
- `apps/api` : API Hono déployée sur Vercel, base PostgreSQL (Neon) via Drizzle.

## Commandes

```bash
pnpm install        # à la première installation, ou quand une dépendance change
pnpm mobile         # démarre Expo
pnpm typecheck      # vérifie les types de l'app et de l'API
pnpm test           # lance les tests de l'API
```

## Configuration

- `apps/mobile/src/config.ts` : clé publique Clerk et adresse de l'API.
- Variables d'environnement de l'API (sur Vercel) : `DATABASE_URL`, `CLERK_SECRET_KEY`.

Les tables sont créées et le contenu importé au premier appel de l'API ; pour réimporter
le contenu après une modification, incrémenter `CONTENT_VERSION` dans `apps/api/src/db/migrate.ts`.

## API v2 (jeu)

Les routes `/v2` portent le nouveau format de leçon et la gamification ; les routes `/v1`
restent en place pour l'app actuellement publiée.

- `apps/api/src/v2/config.ts` : réglages de l'économie (énergie, gemmes, gels, XP, quêtes, ligues).
- `apps/api/src/v2/curriculum.ts` : le parcours en 8 actes.
- `apps/api/src/v2/lessons/` : les leçons rédigées, importées en base ; incrémenter
  `CONTENT_V2_VERSION` dans `apps/api/src/v2/migrate.ts` après une modification.
- Administration du contenu (dans l’app, onglet Profil) : réservée aux comptes dont la métadonnée publique Clerk vaut `{"role": "admin"}` (ou listés dans la variable `ADMIN_USER_IDS`, séparés par des virgules). Statuts : brouillon, à valider, validée, publiée ; seules les leçons publiées sont visibles des joueurs. Une leçon modifiée n’est plus écrasée par l’import automatique.

## Publication

Chaque push sur `main` publie une mise à jour Expo (`apps/mobile/.eas/workflows/publier.yml`).
