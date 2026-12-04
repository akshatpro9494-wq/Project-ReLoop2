# ReLoop v1.3 — P4 Live Firebase, Commercial Collection & Bidirectional UPI Integration Report

## 1. Provisioned Firebase Environment (Verified Identifiers)

The dedicated AI Studio Firebase environment for ReLoop was provisioned and wired into `firebase-applet-config.json`, `firebase.json`, `src/lib/firebaseConfig.ts`, `src/lib/firebase.ts`, and `server/appletConfig.ts`:

| Resource | Exact Value / Status |
| --- | --- |
| Firebase Project ID | `nimble-groove-w5v9p` |
| Auth Domain | `nimble-groove-w5v9p.firebaseapp.com` |
| Web App ID | `1:125857110323:web:99670b0239f07b63f34646` |
| Google OAuth Client ID | `125857110323-heqv8f6st4b9o44ki4sini12s9sdtglf.apps.googleusercontent.com` |
| Active Firestore Database ID | `ai-studio-reloop-ddd9a596-85f2-46bb-8fad-d3cfc156d780` |
| `(default)` Firestore Database | Not created in `nimble-groove-w5v9p` (`404`) |
| Configured Storage Bucket | `nimble-groove-w5v9p.firebasestorage.app` (requires Console initialization) |
| Firestore Rules & Composite Indexes | Updated and deployed cleanly to `ai-studio-reloop-ddd9a596-85f2-46bb-8fad-d3cfc156d780` |
| Public Production Target Host | `https://reloop-five-teal.vercel.app` (manual owner authorization & deployment required) |

## 2. Named Firestore Database vs. Storage Compatibility Architecture

During live inspection of `nimble-groove-w5v9p`:
- Only the Enterprise named Firestore database `ai-studio-reloop-ddd9a596-85f2-46bb-8fad-d3cfc156d780` exists (`(default)` returns `404`), and Firebase Storage is not initialized in the Firebase Console (`404` on bucket object endpoints).
- Firebase Storage cross-service rules (`firestore.get(...)` inside `storage.rules`) only read Firestore's `(default)` database and cannot query a named Firestore database.

**Implemented Resolution (No Weakened Access Controls):**
1. **Default-DB Mode**: If `VITE_FIREBASE_FIRESTORE_DATABASE_ID=(default)` and Firebase Storage is enabled on the `(default)` database, `src/lib/storage.ts` uses Firebase Storage enforced by `storage.rules`.
2. **Named-DB Mode (`/api/storage/*` Proxy)**: When running against the named database `ai-studio-reloop-ddd9a596-85f2-46bb-8fad-d3cfc156d780`, client media uploads/reads route through `/api/storage/upload-url`, `/api/storage/object`, and `/api/storage/delete` (`server/handlers/storage.ts`, `api/storage/[action].ts`), configured via server-only Supabase Storage credentials (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`). The proxy verifies Firebase ID tokens via `jose` against Google JWKS and checks the named Firestore database via REST so unpublished listing images and collection evidence remain restricted to owners, assigned collectors/partners, and admins.
3. **Honest Fallback**: While neither `(default)` Firebase Storage nor Supabase env vars are configured, `/api/health` honestly reports `storageProvider: "disabled"` and photo uploads remain disabled rather than storing unauthenticated files.

## 3. Core P4 Application Capabilities Implemented

- **Genuine Google Sign-In & Auth Error Guidance**: `src/lib/firebase.ts`, `src/lib/firebaseErrors.ts`, and `src/context/ReLoopContext.tsx` handle Google account selection, popup/redirect fallback, session restoration, re-authenticated account deletion, and explicit domain-authorization guidance on `auth/unauthorized-domain`.
- **Partner Facility Onboarding & Private Contact Isolation**: `/partners` and `/partners/apply` (`src/pages/PartnersPage.tsx`) let verified Google users submit applications (`partners/{partnerId}` forced to `verified: false`, `confirmedUpiVpa` disallowed on create, contact PII written atomically to `partners/{partnerId}/private/contact`). Public directory shows only `active && verified` partners while applicants see their own `Pending Admin Verification` submissions.
- **Administrator Governance Console**: `/admin` (`src/pages/AdminPortalPage.tsx`) manages `/settings/operational` live flags (`liveListingsEnabled`, `liveCollectionsEnabled`, `externalUpiEnabled`, fallback confirmed UPI), reviews private partner contacts, verifies facilities with admin-confirmed merchant VPAs (`confirmedUpiVpa` / `confirmedUpiName`), provisions/revokes `/staff/{uid}` collector and partner credentials, resolves disputes, moderates listings, and persists immutable `/auditLogs`.
- **18-Step Collection Lifecycle**: Enforced identically across `src/lib/lifecycle.ts`, `src/context/ReLoopContext.tsx`, `firestore.rules`, `CollectorPortalPage.tsx`, `PartnerPortalPage.tsx`, and `OrderDetailPage.tsx`, including partner collector assignment (`collector_assigned` + `collectorUid`), `unitCount` capture, `collection_attempted` logging with re-dispatch/reschedule, `processing_in_progress`, citizen notifications, and circular outcome verification.
- **Bidirectional UPI Initiation (Honest External Settlement)**:
  - **Direction A (`partner_pays` — Citizen Scrap Payouts)**: Owning citizens grant or revoke explicit per-order payout consent stored at `pickupRequests/{requestId}/payoutAuthorization/details`. Only after consent and a confirmed `finalPricePaise > 0` does `resolveRecipientUpiForOrder` render a QR code (`qrcode`), `"Open Installed UPI App"` (`upi://pay?...`), `"Copy VPA"`, and `"Copy Payment Details"` on `PartnerPortalPage` and `OrderDetailPage`.
  - **Direction B (`citizen_pays` — Repair/Service Fee)**: Resolves strictly from admin-confirmed partner merchant UPI (`partner.confirmedUpiVpa` or matching `/settings/operational` destination).
  - External UPI links remain blocked on demo fixtures, when `externalUpiEnabled: false`, when VPA or positive agreed price is missing, and never claim bank-verified settlement automatically (manual reconciliation stays partner/admin-only).

## 4. Compliance & Verification Matrix

| Requirement / Check | Verdict | Evidence & Scope |
| --- | --- | --- |
| Live Firebase Provisioning & Rules Deploy | **PASS** | `nimble-groove-w5v9p`, DB `ai-studio-reloop-ddd9a596-85f2-46bb-8fad-d3cfc156d780` live (`test/connection` readable); `DeployRules` succeeded cleanly. |
| TypeScript & Security Rules Lint | **PASS** | `npm run lint` (`tsc --noEmit`) & `npm run lint:rules` (`eslint firestore.rules`) exit `0`. |
| Unit Tests (`npm test`) | **PASS** | 11/11 tests passed (`tests/unit/reloop.test.ts`: lifecycle transitions, bidirectional UPI resolution, schemas, error formatting, impact, rule guards). |
| Production & Fixture Vite Builds | **PASS** | `npm run build` (`dist/` verified free of demo fixtures) and `npm run build:fixtures` (`dist-fixture/`) exited `0`. |
| End-to-End Browser Regression (`npm run test:browser`) | **PASS** | 12/12 Playwright Chromium tests passed across `production` (`tests/browser/production.spec.ts`) and `fixtures` (`tests/browser/reloop.spec.ts`), plus `/api/health` readiness checks. |
| Browser Visual Inspection (`playwright-cli`) | **PASS** | Desktop (`1440x900`) and mobile (`390x844`) captures across `/`, `/partners`, `/partners/apply`, `/login`, and `/api/health` showed zero console errors and zero horizontal overflow. |
| Firebase Emulator Integration Tests (`npm run test:integration`) | **EXTERNALLY BLOCKED** | TypeScript compiles cleanly (`tsc --noEmit`), but local Java JRE/JDK is absent in this container (`which java` empty); runnable in CI or local machine with Java installed. |
| Production Hostname Auth, Live Data, Storage Media & Real Money UPI | **EXTERNALLY BLOCKED** | Owner must complete manual Firebase Console authorization for `reloop-five-teal.vercel.app`, bootstrap `/admins/{uid}`, configure storage/Vercel env vars, and verify real UPI accounts outside synthetic fixtures. No real funds were moved. |

## 5. Required Owner Manual Setup Steps (Checklist)

1. **Authorize Production Hostname for Google Sign-In**:
   - Open [Firebase Console](https://console.firebase.google.com/project/nimble-groove-w5v9p/authentication/settings) for project **`nimble-groove-w5v9p`**.
   - Under **Authentication → Sign-in method**, ensure **Google** is enabled and a support email is set.
   - Under **Authentication → Settings → Authorized domains**, add:
     - `reloop-five-teal.vercel.app`
     - (Optional) any preview Vercel hostname or custom domain you intend to test.
2. **Bootstrap First Administrator & Operational Settings**:
   - Sign in once via Google on the deployed app to obtain your Firebase `uid`.
   - In **Firestore Database** (database ID: **`ai-studio-reloop-ddd9a596-85f2-46bb-8fad-d3cfc156d780`**):
     - Create `/admins/{your_uid}` with `{ "uid": "<your_uid>", "createdAt": <serverTimestamp> }`.
     - Create or configure `/settings/operational` either directly or from `/admin` once signed in as admin.
3. **Configure Object Storage (Choose One Option)**:
   - **Recommended for Named DB (`ai-studio-reloop-ddd9a596-85f2-46bb-8fad-d3cfc156d780`)**: Create a private Supabase Storage bucket (e.g. `reloop-media`) and set `VITE_STORAGE_PROVIDER=supabase`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET` in Vercel **Environment Variables**.
   - **Alternative Default DB Option**: Create a `(default)` Firestore database in Firebase Console, initialize **Storage** for bucket `nimble-groove-w5v9p.firebasestorage.app`, deploy `firestore.rules` + `storage.rules` to `(default)`, and set `VITE_FIREBASE_FIRESTORE_DATABASE_ID=(default)` and `VITE_STORAGE_PROVIDER=firebase`.
4. **Sync Repository & Deploy to Vercel**:
   - Commit and push local changes from `main` to `https://github.com/akshatpro9494-wq/Project-ReLoop`.
   - In Vercel Project Settings for `reloop-five-teal.vercel.app`, set `VITE_APP_MODE=live` (optional) and verified Firebase / Storage env vars (keep `VITE_ENABLE_LIVE_LISTINGS`, `VITE_ENABLE_LIVE_COLLECTIONS`, and `VITE_ENABLE_EXTERNAL_UPI` controlled via `/settings/operational` and Vercel env vars only after verifying staging).
   - Verify `/api/health` on `https://reloop-five-teal.vercel.app/api/health` after deploying.
