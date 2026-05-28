# Security Spec

## Data Invariants
1. Products can only be created, updated, or deleted by an Admin.
2. **[F-11 UPDATED]** Admins are defined by having `token.admin === true` custom claim (set via Firebase Admin SDK / Cloud Function).
   - Previously: email-based list (`ALLOWED_ADMIN_EMAILS`) — this has been removed from client code.
   - Source of truth: Firebase Auth custom claims, verified in Firestore Security Rules via `isAdmin()`.
3. Anyone can read the products collection (no sensitive PII inside products).
4. Product fields must match the schema exactly and have correct types.

## The "Dirty Dozen" Payloads
1. Create product as unauthenticated user
2. Create product as authenticated non-admin user
3. Update product as non-admin user
4. Delete product as non-admin user
5. Shadow update: Add unexpected "secretFlag" during product creation by Admin
6. ID Poisoning: Try to create a product with a 150-char ID instead of normal
7. Type bypass: Set `price` to a string instead of number.
8. Self-assign admin: Try to create a doc in `/admins/{uid}` to become admin.
9. Missing required field: Add product without `price`.
10. Update locked fields: Try to update `createdAt` timestamp.
11. PII read: Try to list admins (should be blocked by default-deny)
12. Temporal bypass: Provide client-side timestamp instead of `request.time`.

## Security Fixes Applied (2026-04-29)
- F-01: Firebase config moved from JSON import to VITE_ env variables
- F-02: Email-based admin check removed, replaced with `useAuth().isAdmin` (custom claim)
- F-03: window.open tab-napping mitigated with opener=null
- F-04: localStorage cart data validated before use
- F-05: Dev server no longer bound to 0.0.0.0
- F-06: settings/general write now requires updatedAt == request.time
- F-07: isReasonableSize() comment corrected (counts fields, not bytes)
- F-08: Image upload token null check added
- F-10: Cookie consent dismiss (X) button removed for KVKK compliance

## Security Fixes Applied (2026-04-29) — Code Audit Round 2
- A-01 [CRITICAL]: serviceAccountKey.json private key cleared — placeholder with instructions replaces real credentials. **User must revoke key ID 4d8efd7b30ba4a9d5bb9b379cda45af7d6562510 in Google Cloud Console.**
- A-02 [CRITICAL]: grant-admin.js now uses Application Default Credentials (ADC) instead of importing serviceAccountKey.json directly.
- A-03 [HIGH]: public/_headers added — Cloudflare Pages now serves CSP, X-Frame-Options: DENY, X-Content-Type-Options: nosniff, HSTS, Referrer-Policy, Permissions-Policy headers.
- A-04 [HIGH]: index.html lang fixed to "tr"; referrer meta tag added.
- A-05 [MED]: navbarTheme localStorage value now validated against allowlist before use (prevents type-cast bypass via injected localStorage).
- A-06 [MED]: docs/firebase-blueprint.json outdated /admins/{uid} collection reference removed — that schema was part of the old email-based auth and no longer exists in Firestore rules.
- A-07 [LOW]: .gitignore strengthened with explicit entries for serviceAccountKey patterns and functions/grant-admin.js.

## Remaining Manual Actions Required
1. **[IMMEDIATE]** Revoke Service Account key in Google Cloud Console:
   - URL: https://console.cloud.google.com/iam-admin/serviceaccounts
   - Account: firebase-adminsdk-fbsvc@ilendesign.iam.gserviceaccount.com
   - Key ID to delete: 4d8efd7b30ba4a9d5bb9b379cda45af7d6562510
2. **[RECOMMENDED]** Restrict Firebase API key in Firebase Console to only authorized domains.
3. **[RECOMMENDED]** Enable Firebase App Check enforcement in Firebase Console for Firestore and Storage.
4. **[RECOMMENDED]** Verify the sender domain in the Resend dashboard (SPF/DKIM records) before going live so contact emails are not rejected as spoofed.
5. **[DONE]** Email sending runs server-side via the `/api/contact` Cloudflare Pages Function with reCAPTCHA v3 enforcement; the Resend API key stays in Cloudflare Pages secrets and is never exposed to the browser.
