# ReLoop Architecture

## System Layers
1. **Frontend SPA (`src/`)**: React 19 + TypeScript + Vite + Tailwind CSS v4, bilingual EN/HI translations, route-level lazy loading for heavy map/portal bundles, and PWA offline support (`vite-plugin-pwa`).
2. **Serverless / Local API (`api/*`, `server/*`, `server.ts`)**:
   - `server.ts`: Express server binding port `3000` with Vite middleware in dev and static bundle serving in production.
   - `/api/health`: Non-secret operational readiness endpoint reporting feature flags without leaking credentials.
   - `/api/ai/classify`: Optional server-side Gemini Vision/Text item assistant (`@google/genai`), rate-limited and Zod-validated. Gracefully returns unavailable when `GEMINI_API_KEY` is unset.
   - `vercel.json`: SPA fallback + `/api/*` Vercel serverless routing.
3. **Firebase Security & Data Isolation**:
   - **Public/Catalog**: `/partners`, `/listings`, `/config/operational`
   - **Private PII**: `/users/{uid}/private/profile` (email, phone, UPI ID), `/users/{uid}/savedAddresses/*`, `/pickupRequests/{id}/privateLocation/details`
   - **RBAC**: `/admins/{uid}` and `/staff/{uid}` (authoritative, never client self-promoted).
   - **Append-Only Trails**: `/pickupRequests/{id}/events/*` and `/auditLogs/*`.
   - **Object Storage (`storage.rules`)**: Auth-gated `listings/{uid}/*`, `pickups/{uid}/*`, `proofs/{uid}/*` with strict size (`<=10 MB`) and MIME (`image/jpeg|png|webp`) checks.

## Collection & Payment State Machines
- `src/lib/lifecycle.ts`: Enforces role-authorized state transitions and terminal locking (`completed`, `cancelled`, `rejected`).
- `src/lib/payments.ts`: Prevents citizens from self-reconciling payments and gates external UPI deep links behind explicit admin-confirmed VPA configuration and non-demo order status.
- `src/lib/impact.ts`: Separates measured `totalCollectedKg` from partner-confirmed `verifiedRecycledKg` and computes conservative CO2e displacement only when published WRAP/DEFRA/EPA WARM factors apply.
