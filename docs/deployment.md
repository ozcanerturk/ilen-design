# Deployment Ownership

Frontend hosting is owned by Cloudflare Workers (Next.js via OpenNext). The deploy build runs in CI (`.github/workflows/deploy.yml`); locally the equivalent is `npm run next:cloudflare:build:fresh`, which refreshes the homepage snapshot, runs `next build`, and produces the `.open-next/` worker bundle. See `docs/nextjs-deploy.md` for the full pipeline.

Firebase remains the backend control plane:

- `firebase.json` is the deployable Firebase config for Firestore rules and indexes (no Cloud Functions are deployed; Cloud Functions API is disabled on the Spark plan).
- Admin "Canlıya Yayınla" deploys are triggered by `src/app/api/deploy` (Next route handler) via GitHub `repository_dispatch`, which runs `.github/workflows/deploy.yml` (snapshot refresh → next build → opennext → wrangler deploy → zone cache purge). The route applies a server-side throttle to prevent dispatch spam. The old Firebase callable deploy trigger (`cloudflareDeploy.js` / `snapshotAutoDeploy.js`) was removed in 2026-05.
- `firebase.json` intentionally does not contain a Hosting section. This keeps accidental `firebase deploy --only hosting` runs from publishing a frontend that bypasses the security headers and CSP hardening pipeline.

Schema notes live in `docs/firebase-blueprint.json`. That file is documentation only and must not be treated as Firebase deploy config.
