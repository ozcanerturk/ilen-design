# Ilen Design

> A modern, SEO-first e-commerce experience for handcrafted wooden products, powered by React, TypeScript, Vite, Firebase, and Cloudflare.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=111)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=fff)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=fff)
![Firebase](https://img.shields.io/badge/Firebase-Backend-FFCA28?logo=firebase&logoColor=111)
![Cloudflare](https://img.shields.io/badge/Cloudflare-Pages%20%2B%20R2-F38020?logo=cloudflare&logoColor=fff)

Ilen Design is a production-oriented storefront for custom wooden planters, garden fences, outdoor decor, and made-to-order wooden products. The project combines a fast public shopping experience with an admin-driven content system, serverless integrations, SEO prerendering, responsive image delivery, and a Cloudflare-first deployment pipeline.

## ✨ Key Features

- 🛒 Fast cart management with quantity clamping, local persistence, cross-tab sync, and WhatsApp-assisted checkout.
- ❤️ Favorite products with lightweight local UX and product rehydration from Firestore.
- 🔎 Header search with live product suggestions and category-aware filtering.
- 🪵 Product catalog with category routes, SEO slugs, best seller, discount, new arrival, low stock, and custom badge support.
- 🖼️ Responsive image upload flow with browser-side WebP compression and Cloudflare R2 worker delivery.
- 🏠 Snapshot-powered homepage for hero banners, promo posters, stories, FAQs, testimonials, and featured product rails.
- 🧭 SEO-ready routing with canonical URLs, sitemap generation, prerendered route metadata, JSON-LD schemas, and CSP hardening.
- 🔐 Admin panel protected by Firebase Auth, custom admin claims, Firestore rules, and Firebase App Check.
- 📩 Contact form powered by Resend and reCAPTCHA, with WhatsApp fallback.
- 🌗 Public dark theme toggle, responsive mobile drawer, accessible cart sidebar, cookie notice, and performance-aware lazy loading.
- ☁️ Cloudflare Pages deployment with Firebase Functions as the backend control plane.

## 🧱 Tech Stack

### Frontend

- React 19
- TypeScript 5.8
- Vite 6
- React Router 7
- Tailwind CSS 4 through `@tailwindcss/vite`
- Framer Motion
- Lucide React icons

### Backend and Serverless

- Firebase Authentication
- Cloud Firestore
- Firebase App Check
- Firebase Cloud Functions for deployed callable admin operations
- Cloudflare Pages
- Cloudflare R2 image storage through a Worker upload endpoint
- Resend for contact message delivery
- Google reCAPTCHA v2 and v3/App Check

### SEO, Build, and Quality

- Static SEO file generation with `scripts/generate-seo-files.mjs`
- Route prerender metadata with `scripts/prerender-seo.mjs`
- Homepage snapshot validation and export
- CSP and security header hardening with `scripts/harden-csp.mjs`
- ESLint 10, TypeScript type checking, Firestore rules linting

## ✅ Prerequisites

Install the following before running the project:

- Node.js `22.16.0` or compatible Node 22 LTS runtime
- npm, included with Node.js
- Firebase CLI, required for deploying Firestore rules, indexes, and Functions
- A Firebase project with Auth, Firestore, App Check, and Functions enabled
- A Cloudflare account with Pages and R2 configured
- Optional: a Resend account and reCAPTCHA keys for the contact form

The repository includes a `.node-version` file:

```bash
22.16.0
```

## 🚀 Getting Started

Clone the repository:

```bash
git clone https://github.com/your-org/ilen-design.git
cd ilen-design
```

Install frontend dependencies:

```bash
npm install
```

Install Firebase Functions dependencies when working with backend scripts:

```bash
npm --prefix functions install
```

Create your local environment file:

```bash
cp .env.example .env.local
```

Start the local development server:

```bash
npm run dev
```

Open the app:

```text
http://localhost:3000
```

## 🔐 Environment Variables

Copy `.env.example` to `.env.local` and fill in the values for your Firebase, Cloudflare, Resend, and contact integrations.

| Variable | Required | Description |
| --- | --- | --- |
| `RESEND_API_KEY` | Contact form (server) | Resend API key used by the `/api/contact` Cloudflare Pages Function. |
| `RESEND_FROM_EMAIL` | Contact form (server) | Verified sender address on a Resend-validated domain (e.g. `noreply@ilendesign.com`). |
| `RESEND_TO_EMAIL` | Contact form (server) | Inbox that receives contact form submissions. |
| `VITE_RECAPTCHA_SITE_KEY` | Contact form | Google reCAPTCHA v2 site key used by the contact page. |
| `VITE_WHATSAPP_NUMBER` | Checkout | WhatsApp number used for cart checkout and quick contact links. |
| `VITE_IMAGE_UPLOADER_URL` | Admin uploads | Cloudflare Worker endpoint that uploads images to R2. |
| `VITE_SITE_URL` | SEO | Public site origin, for example `https://www.ilendesign.com`. |
| `VITE_BUSINESS_STREET_ADDRESS` | SEO | Business street address for LocalBusiness structured data. |
| `VITE_BUSINESS_ADDRESS_LOCALITY` | SEO | City or locality for LocalBusiness structured data. |
| `VITE_BUSINESS_ADDRESS_REGION` | SEO | Region or province for LocalBusiness structured data. |
| `VITE_BUSINESS_POSTAL_CODE` | SEO | Postal code for LocalBusiness structured data. |
| `VITE_FIREBASE_API_KEY` | Firebase | Firebase web app API key. |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase | Firebase auth domain. |
| `VITE_FIREBASE_PROJECT_ID` | Firebase | Firebase project ID. |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase | Firebase storage bucket value from project settings. |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase | Firebase messaging sender ID. |
| `VITE_FIREBASE_APP_ID` | Firebase | Firebase web app ID. |
| `VITE_FIREBASE_MEASUREMENT_ID` | Optional | Firebase measurement ID. Analytics is not required by the current app. |
| `VITE_FIREBASE_APP_CHECK_SITE_KEY` | Firebase | reCAPTCHA v3 site key used by Firebase App Check. |
| `VITE_FIREBASE_APPCHECK_DEBUG_TOKEN` | Local only | Local App Check debug token. Leave empty unless localhost is blocked. |
| `ALLOW_PUBLIC_FIRESTORE_REST_SNAPSHOT` | Snapshot build fallback | Set to `true` only when the homepage snapshot exporter is intentionally allowed to read public Firestore data through the REST API and Firestore Security Rules. Prefer Admin SDK credentials. |
| `FIREBASE_API_KEY` | Snapshot build fallback | Optional server-side alias for the REST fallback key. If omitted, the exporter falls back to `VITE_FIREBASE_API_KEY`. |

Server-side Firebase Functions secrets must not use the `VITE_` prefix.

```bash
firebase functions:secrets:set CLOUDFLARE_DEPLOY_HOOK_URL
```

## 🗂️ Folder Structure

```text
ilen-design/
├── docs/                         # Deployment notes and Firebase blueprint docs
├── functions/                    # Deployed callable Functions plus local admin utilities
│   ├── cloudflareDeploy.js        # Deployed callable Cloudflare Pages deploy trigger
│   ├── exportHomepageSnapshot.js  # Local homepage snapshot exporter
│   ├── backfillProductSearchTerms.js # Local product search-term backfill utility
│   └── setAdminClaim.js           # Deployed admin claim grant and revoke handlers
├── public/                       # Static assets, headers, redirects, SEO outputs
│   ├── _headers                   # Cloudflare security headers
│   ├── _redirects                 # Cloudflare Pages SPA and 404 rules
│   ├── homepage-snapshot.json     # Generated public homepage data
│   ├── robots.txt
│   └── sitemap.xml
├── scripts/                      # Build, SEO, CSP, and validation scripts
├── src/
│   ├── components/               # Reusable UI, layout, admin, cart, home, product detail
│   ├── constants/                # Shared product and category constants
│   ├── hooks/                    # Cart, favorites, search, modal, navbar, object URL hooks
│   ├── pages/                    # Route-level pages and admin panel
│   ├── services/                 # Firebase, Firestore queries, snapshots, SEO deploy
│   ├── utils/                    # SEO, image variants, upload, storage, slug, WhatsApp helpers
│   ├── App.tsx                   # App shell, header, cart, footer, public UI orchestration
│   ├── AppRoutes.tsx             # Public and admin route map
│   └── main.tsx                  # React entrypoint and chunk recovery
├── tests/                        # Snapshot validation tests
├── firestore.rules               # Firestore security rules
├── firestore.indexes.json        # Firestore indexes
├── vite.config.ts                # Vite config and homepage HTML optimizations
└── package.json                  # Project scripts and dependencies
```

## 🧪 Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Vite on port `3000`. |
| `npm run build` | Validates encoding and homepage snapshot, generates SEO files, builds Vite, prerenders SEO, and hardens CSP. |
| `npm run preview` | Serves the production build locally. |
| `npm run clean` | Removes the `dist/` directory. |
| `npm run test` | Runs homepage snapshot validation tests. |
| `npm run typecheck` | Runs TypeScript with `--noEmit`. |
| `npm run lint:code` | Runs ESLint across source, scripts, tests, Functions, and Vite config. |
| `npm run lint:rules` | Lints Firestore security rules. |
| `npm run lint` | Runs typecheck, code lint, and rules lint. |
| `npm run verify` | Runs the full local verification suite. |
| `npm run validate:encoding` | Checks text files for encoding problems. |
| `npm run validate:homepage-snapshot` | Validates `public/homepage-snapshot.json`. |
| `npm run seo:generate` | Generates static SEO assets such as sitemap and robots output. |
| `npm run seo:prerender` | Applies prerendered SEO metadata to route HTML outputs. |
| `npm run snapshot:homepage` | Exports the homepage snapshot through the Functions workspace. |
| `npm run build:with-snapshot` | Exports homepage snapshot, then builds the app. |
| `npm run build:cloudflare` | Installs Functions dependencies, exports snapshot, and builds for Cloudflare Pages. |

Functions workspace maintenance commands:

```bash
npm --prefix functions run export:homepage-snapshot
npm --prefix functions run backfill:product-search
```

## 🏗️ Architecture Overview

```mermaid
flowchart LR
  Admin["Admin Panel"] --> Firestore["Cloud Firestore"]
  Admin --> UploadWorker["Cloudflare Worker Upload API"]
  UploadWorker --> R2["Cloudflare R2 Images"]
  Firestore --> Snapshot["Homepage Snapshot"]
  Snapshot --> Build["Vite and SEO Build Pipeline"]
  Build --> Pages["Cloudflare Pages"]
  Pages --> Shopper["Public Storefront"]
  Shopper --> WhatsApp["WhatsApp Checkout"]
  Shopper --> ContactApi["/api/contact (Resend)"]
  Functions["Firebase Functions"] --> PagesHook["Cloudflare Deploy Hook"]
  Functions --> Firestore
```

The public storefront is designed to be fast on first paint. Homepage content is exported into a snapshot, compacted into the build, and used by Vite to preload critical hero assets. Firestore remains the source of truth for admin-managed content, while Cloudflare Pages owns frontend hosting.

Homepage snapshot export should normally run with Firebase Admin SDK credentials, which can read Firestore server-side and then compact only public, active storefront data into `public/homepage-snapshot.json`. A public REST fallback exists for constrained CI environments, but it is opt-in through `ALLOW_PUBLIC_FIRESTORE_REST_SNAPSHOT=true`. That fallback does not bypass Firestore Security Rules; it can read only data that the public rules already allow, including `products` documents matching `isActive == true`.

## 🔎 SEO Strategy

- Human-readable routes for products and categories.
- Canonical URL generation from `VITE_SITE_URL`.
- Sitemap and robots generation during build.
- JSON-LD for WebPage, Product, Breadcrumb, FAQ, About, Reviews, Contact, and LocalBusiness contexts.
- Route-level metadata prerendering for crawlers.
- Homepage hero preload and inline snapshot optimization for LCP.
- Cloudflare `_headers` plus CSP hardening after the Vite build.

## 🛡️ Security and Compliance Notes

- Admin access is gated by Firebase Auth and custom admin claims.
- Firestore access is governed by `firestore.rules`.
- Firebase App Check protects Firebase resources from unauthorized clients.
- Contact submissions are handled server-side by the `/api/contact` Cloudflare Pages Function, which verifies a reCAPTCHA v3 token before relaying the message through Resend.
- The Resend API key is never exposed to the browser — keep it in Cloudflare Pages environment variables (Secret type). The sender address must live on a domain you have verified inside the Resend dashboard.
- Firebase web API keys are browser-visible by design. Keep Firebase API key restrictions, App Check enforcement, and Firestore public read rules aligned with the public REST snapshot fallback before enabling it in CI.
- Cloudflare headers and CSP are generated in the production build.
- Public cookie messaging should stay aligned with the actual third-party services used by the app.
- Do not commit real `.env.local` values, Firebase service account files, or Cloudflare deploy hooks.

## ☁️ Deployment

Frontend hosting is owned by Cloudflare Pages. The recommended Cloudflare build command is:

```bash
npm run build:cloudflare
```

Use `dist/` as the build output directory.

Firebase remains the backend control plane for:

- Firestore rules
- Firestore indexes
- Firebase Functions exported from `functions/index.js`
- Cloudflare Pages deploy hook trigger, exported as a callable Function
- Admin claim management, exported as callable Functions

The Functions runtime is currently selected by `functions/package.json` with `engines.node: "20"`. Firebase also supports a `functions.runtime` value in `firebase.json`, but this project keeps the runtime in one place unless a future deployment setup needs a Firebase-level override.

Deploy Firebase backend resources separately:

```bash
firebase deploy --only firestore,functions
```

The repository intentionally does not use Firebase Hosting for the frontend. See `docs/deployment.md` for the deployment ownership model.

## 🧭 Roadmap

- 💳 Add a dedicated payment provider integration when business operations require online card payments.
- 📦 Add order lifecycle management beyond WhatsApp-assisted checkout.
- 📊 Add consent-aware analytics after KVKK/GDPR text and runtime behavior are fully aligned.
- 🧾 Add invoice, stock reservation, and fulfillment workflows.
- 🧪 Expand automated UI and accessibility coverage for admin and public flows.
- 🌍 Add multilingual storefront support if the brand expands beyond Turkish customers.

## 🤝 Contributing

1. Create a feature branch.
2. Keep changes focused and aligned with existing patterns.
3. Run verification before opening a pull request.
4. Include screenshots for UI changes and describe any Firestore or environment changes.

```bash
npm run verify
```

## 📄 License

This project is private by default. Add a license file before publishing it as an open-source repository.
