# Deployment Ownership

Frontend hosting is owned by Cloudflare Pages. Use `npm run build:cloudflare` for the Cloudflare build path; it installs function dependencies, exports the homepage snapshot, and builds the static `dist/` output.

Firebase remains the backend control plane:

- `firebase.json` is the deployable Firebase config for Firestore rules, Firestore indexes, and Cloud Functions.
- `functions/cloudflareDeploy.js` is a Firebase callable function that triggers the Cloudflare Pages deploy hook for admin SEO publishes.
- `firebase.json` still contains a Hosting section for compatibility, but production frontend deploys should not use Firebase Hosting unless the DNS/hosting ownership is intentionally changed.

Schema notes live in `docs/firebase-blueprint.json`. That file is documentation only and must not be treated as Firebase deploy config.
