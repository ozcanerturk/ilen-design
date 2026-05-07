# Deployment Ownership

Frontend hosting is owned by Cloudflare Pages. Use `npm run build:cloudflare` for the Cloudflare build path; it installs function dependencies, exports the homepage snapshot, and builds the static `dist/` output.

Firebase remains the backend control plane:

- `firebase.json` is the deployable Firebase config for Firestore rules, Firestore indexes, and Cloud Functions.
- `functions/cloudflareDeploy.js` is a Firebase callable function that triggers the Cloudflare Pages deploy hook for admin SEO publishes.
- `firebase.json` intentionally does not contain a Hosting section. This keeps accidental `firebase deploy --only hosting` runs from publishing a frontend that bypasses the Cloudflare `_headers`, `_redirects`, and CSP hardening pipeline.

Schema notes live in `docs/firebase-blueprint.json`. That file is documentation only and must not be treated as Firebase deploy config.
