# ReLoop — Product Requirements & Technical Architecture Blueprint

**Tagline:** Waste Less. Live Better.  
**Initial Target Region:** Jabalpur, Madhya Pradesh, India  
**Document Purpose:** Architectural foundation and product specification for subsequent implementation in Google AI Studio and independent production deployment on Vercel.

---

## 1. Product Vision

ReLoop is a circular economy platform connecting citizens, scrap dealers, collection partners, authorized recyclers, repair technicians, refurbishment centres, and NGOs in Jabalpur, Madhya Pradesh. Its objective is to reduce landfill waste by making recycling, e-waste disposal, repair, donation, exchange, and scrap sales as convenient as modern e-commerce and logistics applications, delivered with an **Organic Luxury** environmental-technology aesthetic.

---

## 2. Functional Scope

### In Scope (P0)
- Four role-gated portals: Citizen, Collector, Business/Organization Partner, Administrator.
- Six service categories with category-specific intake forms and hazardous-material guidance.
- Real Firebase Authentication (Google Sign-In) and Cloud Firestore persistence.
- Device-adaptive camera capture (MediaDevices API) and persistent object storage.
- Three-mode GPS/map location selection (Geolocation API, Leaflet/OSM, manual entry).
- Payment-method selection UI, Citizen UPI ID linking, and external UPI intent/QR initiation.
- End-to-end 16-stage collection lifecycle with cancellation, rescheduling, and dispute handling.
- Environmental impact dashboard with transparent, non-fabricated calculation formulas.
- Optional Gemini AI assistance (strictly non-blocking; full core app works without `GEMINI_API_KEY`).
- Responsive mobile/desktop UX with adaptive motion targeting up to 165 FPS.
- Vercel-compatible SPA + serverless API architecture.

### Out of Scope (P0)
- Live payment gateway processing (cards, net banking, automated UPI settlement).
- Continuous background GPS tracking.
- Automated commercial partner onboarding without administrator verification.
- Invented/hardcoded real-world Jabalpur collection partners or recycling facilities (only clearly flagged synthetic demo records may be used in non-production environments).

---

## 3. User Roles

| Role | Portal Capabilities | Authorization & Constraints |
| :--- | :--- | :--- |
| **Citizen** | Google Sign-In, profile, item listings, camera/file uploads, pickup scheduling, GPS/saved addresses, linked UPI ID, payment preferences, live collection tracking, transaction history, environmental dashboard. | Default role on sign-up. Can only read/write own profile, private addresses, UPI ID, and own collection requests. |
| **Collector** | View authorized/assigned collection requests, accept/reject requests, manage pickup schedules, view assigned pickup coordinates, update progress, record actual material weights/quantities, document partner handover. | Requires `role: "collector"` provisioned by an Admin. Sees precise pickup addresses only for assigned active requests. |
| **Business / Organization Partner** | Manage accepted material categories, configure indicative pricing, toggle collection availability, process received items, record repair/donation/reuse/recycling outcomes, record externally initiated payments. | Requires `role: "partner"` and `verified: true` granted by an Admin before appearing in live citizen partner discovery. |
| **Administrator** | Manage users and role claims, verify/suspend partners, review disputes, moderate listings, monitor collection activity, inspect environmental aggregates and immutable audit logs. | Requires `role: "admin"`. Ordinary users cannot self-assign admin privileges; provisioned exclusively via Firebase Admin SDK / custom claims. |

---

## 4. Service Categories

Every category uses a dedicated Zod-validated intake schema capturing item description, condition, estimated quantity/weight, optional price expectation, photographs, and pickup request details:

1. **Recycle:** Paper, plastic, metal, glass, cardboard, and segregated dry recyclables.
2. **E-Waste:** Computers, phones, electronics, batteries, and appliances. *Mandatory safety banner:* instructs users to tape battery terminals, isolate swollen/damaged lithium-ion cells in non-conductive containers, and never crush or compact devices.
3. **Donate:** Usable clothes, books, furniture, and household goods routed to verified NGOs/community partners.
4. **Repair:** Connects citizens with participating repair technicians for appliances, electronics, and furniture.
5. **Exchange:** Peer-to-peer or partner-facilitated listing and exchange of reusable goods.
6. **Sell Scrap:** Monetized sale of recyclable materials to participating scrap dealers with indicative rate cards.

*Constraint:* No real collection partners or authorized recycling facilities are invented or pre-populated as live entities.

---

## 5. Collection Lifecycle

### End-to-End 16-Step Flow
1. Citizen selects a service category.
2. Citizen enters item details, condition, and estimated quantity.
3. Citizen captures or uploads photographs (persisted to object storage).
4. Citizen selects pickup location (GPS, map pin, or manual address).
5. Citizen selects a verified participating collection partner.
6. Citizen selects an available pickup time slot.
7. Citizen reviews indicative pricing (or ₹0 for donation/exchange).
8. Citizen selects payment method or scrap payout preference.
9. Collection request is persistently registered in Firestore (`status: "requested"`).
10. Collector accepts the request (`"accepted"`) or rejects it (`"rejected"`).
11. Collector updates en-route/arrival progress (`"in_progress"`).
12. Collector records actual material quantity and verified weight at pickup (`"weighed"`).
13. Final price is mutually agreed where applicable.
14. External payment initiation/receipt details are recorded honestly.
15. Material handover to processing partner is documented (`"handed_over"`).
16. Partner records final outcome: `repaired`, `donated`, `reused`, or `recycled` (`"completed"`).

### Edge States & Integrity
- **Cancellation / Rescheduling:** Permitted by Citizen before `"in_progress"` via atomic Firestore transaction; Collector rejection frees the slot and notifies the Citizen.
- **Incomplete Collections & Disputes:** Either party may flag `"disputed"` or `"incomplete"` with reason codes, locking automated state transitions until Admin review.
- **Duplicate & Transition Guards:** Client-generated idempotency keys (`requestIdempotencyKey`) prevent double submissions; Firestore security rules and server-side state-machine validation enforce valid role-specific transitions.

### Environmental Impact Dashboard & Optional AI
- **Impact Metrics:** Computed strictly from completed Firestore records—never fabricated: *verified weight collected*, *weight actually recycled* (tracked separately from collected weight), *items donated*, *items repaired*, *items reused*, *completed collections*, and *scrap earnings recorded*. Estimated CO₂e reductions apply published material-specific emission factors (e.g., paper, aluminum, PET) and are explicitly labeled as estimates with visible assumptions.
- **Optional Gemini AI:** Assists with photo-based item identification, material classification, category suggestion, and listing descriptions via `/api/ai/classify`. Strictly optional: the entire core app works without `GEMINI_API_KEY`. AI never certifies electrical/battery safety, verified item value, or payment confirmation, and sensitive user data is never sent without consent.

---

## 6. Authentication

- **Provider:** Firebase Authentication with **Google Sign-In** (`signInWithPopup` on desktop; `signInWithRedirect` fallback on restrictive mobile webviews).
- **Lifecycle & Session Restoration:** `onAuthStateChanged` restores sessions across reloads and synchronizes user profiles across devices via Firestore `/users/{uid}`.
- **Role-Based Authorization:** Roles (`citizen`, `collector`, `partner`, `admin`) are stored in Firebase Auth Custom Claims (authoritative for security rules) and mirrored in `/users/{uid}` for UI routing.
- **Protected Routes:** React route guards verify both authenticated state and required role claim before rendering portal bundles.
- **Admin Provisioning:** Bootstrapped out-of-band via a privileged Firebase Admin SDK script or CLI using service-account credentials; zero client-side escalation paths exist.

---

## 7. Database Architecture

**Primary Store:** Cloud Firestore (no process-local `Map`s or in-memory arrays as production storage).  
**Offline Support:** IndexedDB persistence enabled via `persistentLocalCache` for resilient mobile field use, while keeping server-authoritative writes for state transitions.

### Core Collections
- `/users/{uid}`: Public display name, role mirror, `createdAt`, environmental summary counters.
- `/users/{uid}/private/profile`: Saved pickup addresses, linked UPI ID (masked in UI), notification preferences.
- `/partners/{partnerId}`: Organization name, `isDemoData: boolean`, accepted categories, indicative pricing table, service radius (Jabalpur zones), `verified: boolean`, `active: boolean`.
- `/collections/{collectionId}`: `citizenId`, `collectorId`, `partnerId`, `serviceCategory`, `status`, `items[]`, `photoUrls[]`, `pickupSlot`, `pickupLocationRef` (restricted), `estimatedWeightKg`, `actualWeightKg`, `indicativePrice`, `finalPrice`, `paymentStatus`, `outcome`, `idempotencyKey`, timestamps.
- `/collections/{collectionId}/events/{eventId}`: Immutable status, weight, handover, and payment audit trail.
- `/disputes/{disputeId}`: Linked `collectionId`, reporter `uid`, reason, evidence URLs, admin resolution.
- `/auditLogs/{logId}`: Admin-only append-only log of role changes, partner verifications, and moderations.

### Security & Synthetic Data Isolation
- Firestore Security Rules enforce `request.auth != null`, ownership (`resource.data.citizenId == request.auth.uid`), assigned-collector checks, and custom-claim role checks.
- Demonstration records are strictly tagged `isDemoData: true` in an isolated namespace/filter and never mixed with genuine operational records.

---

## 8. Camera and Image Storage

### Capture & Upload Pipeline
- **Explicit Consent:** Camera permission is requested only after explicit user tap/click. All `MediaStreamTrack` instances are stopped immediately on capture, retake, or modal close.
- **Desktop / Laptop:** Uses `navigator.mediaDevices.getUserMedia` with live preview, multi-camera selector (`enumerateDevices`), capture, retake, drag-and-drop zone, and graceful permission-denied / no-camera file-picker fallback.
- **Mobile / Tablet:** Prefers rear camera via `facingMode: { ideal: "environment" }`, camera-flip toggle, retake, and `<input type="file" accept="image/*" capture="environment">` native fallback.
- **Client Processing (All Devices):** Validates MIME type (`image/jpeg`, `image/png`, `image/webp`) and max size (e.g., 10 MB raw), strips EXIF/GPS metadata by re-encoding onto an HTML5 `<canvas>`, compresses to WebP/JPEG (max 1600px edge), supports multi-photo preview/removal/replacement, upload progress, and retry on failure.

### Persistent Storage
- Uploaded blobs are stored in **Firebase Storage** (or S3-compatible object storage if Firebase Blaze billing is not enabled—see Section 17).
- **Never** treat `blob:` URLs, base64 data URIs, or local filesystem paths as completed uploads.
- Firestore stores only persistent storage paths/URLs. Storage Rules restrict write size/MIME type and limit read/delete access to the owning citizen, assigned collector/partner, and admins.

---

## 9. GPS and Maps

- **Three Selection Modes:**
  1. **Current Location:** `navigator.geolocation.getCurrentPosition` (`enableHighAccuracy: true`, 10s timeout) with explicit permission prompt, accuracy indicator (meters), and clean fallback on denial or timeout.
  2. **Interactive Map:** Lazy-loaded **Leaflet** map centered on Jabalpur (`23.1815° N, 79.9864° E`) using OpenStreetMap tiles with required OSM attribution and optional rate-limited Nominatim reverse geocoding.
  3. **Manual Entry:** Structured street, locality, landmark, and PIN code form.
- **Privacy & Discovery:** Citizens save labeled addresses in `/users/{uid}/private/profile`. Public/partner discovery uses coarse geohashes or locality zones; precise coordinates and street addresses are disclosed **only** to the assigned collector and partner for an active collection. No continuous background tracking is performed.

---

## 10. Payment Interface and UPI Linking

- **Supported Selection UI:** UPI, Credit/Debit Card (explicitly labeled *"Gateway integration unavailable in this release"*), Net Banking (explicitly labeled *"Gateway integration unavailable"*), and Cash on Pickup.
- **Credential Safety:** ReLoop **never** collects card numbers, CVVs, UPI PINs, or net-banking passwords.
- **External UPI Initiation:**
  - Opens external UPI apps via `upi://pay` deep links on mobile and generates a standard **UPI QR code** on desktop.
  - Platform owner's proposed contact `[redacted contact]` is documented strictly as an **unverified payment contact**, NOT a confirmed merchant UPI VPA. External UPI initiation remains disabled until a confirmed, validated recipient UPI ID (`handle@bank`) is configured.
- **Citizen UPI Linking (Scrap Payouts):** Citizens can add, edit, remove, and validate format of their own UPI ID in private profile settings, displayed masked (`a***@oksbi`) and restricted to the citizen and authorized payout participants. Saving a UPI ID does not verify bank ownership.
- **Honest Payment State Machine:**
  `method_selected` → `initiated_externally` → `reported_by_participant` → `awaiting_verification` → `manually_reconciled` | `cancelled_or_failed`.
  Opening a UPI app **never** marks a payment successful. Citizen service payments and scrap-dealer-to-citizen payouts are tracked as distinct transaction directions.
- **Future Gateway Path:** Add a Vercel serverless webhook (`/api/payments/webhook`) with HMAC signature verification and Razorpay/Cashfree SDK integration to transition `awaiting_verification` to `gateway_verified`.

---

## 11. Visual Identity

- **Design Philosophy:** **Organic Luxury** — refined editorial typography, generous whitespace, subtle natural paper/linen textures, and organic geometry; zero generic green gradients, heavy drop shadows, or clichéd recycling clip-art.
- **Color Palette:**
  - Deep Forest: `#163D2B` (primary brand anchor, dark surfaces)
  - Emerald: `#287A50` (primary actions, active states)
  - Soft Lime: `#CDE89A` (subtle highlights, sustainability badges)
  - Warm Ivory: `#F7F6EF` (primary canvas background)
  - Earth Brown: `#92785C` (secondary warmth, craft accents)
  - Charcoal: `#242D28` (high-contrast body typography)

---

## 12. Responsive Design

- **Mobile (< 768px):** Native-like bottom navigation bar, thumb-zone primary CTAs, swipeable bottom sheets for slots/filters, one-tap rear-camera launch, safe-area inset padding (`env(safe-area-inset-*)`).
- **Desktop (≥ 1024px):** Top navigation bar, multi-column marketplace/catalog grids, contextual side-drawer inspectors, drag-and-drop multi-photo uploader, keyboard-navigable tables for Collector/Partner/Admin portals.
- **Accessibility:** WCAG 2.1 AA contrast, visible focus rings, semantic landmarks, and full `prefers-reduced-motion` support.

---

## 13. Adaptive Motion

- **Centralized Motion System:** Built on **Motion**, CSS animations, and the Web Animations API, animating compositor-friendly `transform` and `opacity` properties only.
- **Refresh-Rate Support:** Supports 60 Hz, 90 Hz, 120 Hz, 144 Hz, and up to **165 FPS** without an artificial 60 FPS cap. Custom loops use time-based `requestAnimationFrame` deltas clamped to avoid exceeding the 165 FPS ceiling. *Caveat:* Exact refresh-rate detection and strict frame-rate locking cannot be guaranteed across all browsers/OS compositors.
- **Interactions:** Interruptible spring transitions, shared-element card-to-detail transitions, gesture-driven bottom sheets, tactile press feedback, and native scrolling (no scroll-jacking, no decorative Three.js, no continuous background loops).

---

## 14. Security and Privacy

| Threat | Mitigation |
| :--- | :--- |
| **Auth Bypass & Privilege Escalation** | Firebase ID token verification + Custom Claims checked in Firestore Rules and serverless APIs; no client-writable role fields. |
| **Broken Access Control / Cross-User Data** | Strict document ownership rules; precise addresses and UPI IDs stored in private subcollections or gated by active assignment. |
| **Malicious Uploads & EXIF Leakage** | Client-side Canvas re-encoding strips EXIF/GPS metadata; Storage Rules enforce MIME allowlist and size caps. |
| **Fake Payment Confirmations** | Payment states require manual participant reporting and reconciliation; deep-link launch cannot trigger `reconciled`. |
| **Duplicate Submissions & Flooding** | Idempotency keys on collection creation; Firestore rule rate/size limits and serverless API rate limiting. |
| **Secret Exposure** | Server secrets (`FIREBASE_ADMIN_*`, `GEMINI_API_KEY`) reside exclusively in Vercel environment variables, never in `VITE_*` client bundles. |
| **Account & Data Deletion** | Self-service account deletion workflow anonymizing/purging private profile, UPI ID, and storage objects while retaining anonymized statutory audit records. |

---

## 15. Deployment Architecture

- **Stack:** React, TypeScript, Vite, Tailwind CSS, Motion, Zod, Leaflet, Firebase SDK (modular tree-shaken imports), PWA manifest/service worker, single authoritative lockfile (`package-lock.json` or `pnpm-lock.yaml`) enforced in GitHub Actions CI.
- **Vercel Compatibility:**
  - Static frontend build (`dist/`) with `vercel.json` SPA fallback (`"/(.*)" -> "/index.html"`).
  - Relative serverless API routes (`/api/*`) for admin provisioning, optional Gemini proxy (`/api/ai/classify`), and future payment webhooks.
  - **Environment Variables:** Public `VITE_FIREBASE_*` keys on client; private `FIREBASE_SERVICE_ACCOUNT` and `GEMINI_API_KEY` server-only.
  - **Firebase Authorized Domains:** Production Vercel domain (`*.vercel.app` / custom domain) must be added in Firebase Console → Authentication → Settings.
  - **HTTPS:** Provided by Vercel by default (mandatory for MediaDevices camera and Geolocation APIs). Public visitors access the app without any Vercel account.

### Performance Engineering Targets (Non-Guaranteed Goals)
- Lighthouse Mobile Performance: **95+** | LCP: **≤ 1.8s** | INP: **≤ 100ms** | CLS: **≤ 0.05**
- Initial compressed JS on non-map routes: **< 150 KB** via route-based code splitting, lazy-loaded Leaflet, and selective Firebase imports.

---

## 16. Testing and Acceptance Criteria

| Requirement | Verification Criterion | Current Status |
| :--- | :--- | :--- |
| **Google Sign-In & Profile Sync** | Sign in on Browser A, update profile, sign in on Browser B; profile and session persist across restarts. | *Unverified (Pre-implementation)* |
| **Firestore Persistence** | Create collection request, restart server/browser; record remains readable in Firestore. | *Unverified (Pre-implementation)* |
| **Camera (Desktop & Mobile)** | Live preview, rear-camera preference on mobile, EXIF stripped, track stopped on close, permission-denied fallback works. | *Unverified (Pre-implementation)* |
| **Persistent Image Upload** | Uploaded image returns persistent storage URL, survives reload, and blocks unauthorized access. | *Unverified (Pre-implementation)* |
| **GPS, Map & Manual Address** | Geolocation, Leaflet pin drag, manual entry, and denied-GPS fallback all produce valid pickup payloads. | *Unverified (Pre-implementation)* |
| **UPI Linking & Initiation** | Citizen adds/edits/masks/deletes UPI ID; external UPI deep-link/QR blocked without confirmed recipient VPA; status stays `initiated_externally`. | *Unverified (Pre-implementation)* |
| **Collection & RBAC** | Full 16-step lifecycle completes; Citizen cannot access Admin/Collector routes or mutate others' records. | *Unverified (Pre-implementation)* |
| **Responsive, Motion & Build** | Mobile/desktop layouts verified; interruptible transitions; `vite build` and Vercel preview deploy succeed cleanly. | *Unverified (Pre-implementation)* |

*Note:* All items above are architectural specifications and remain **unimplemented and unverified** until application development begins.

---

## 17. External Dependencies and Limitations

1. **Firebase Project & Billing:** Google Sign-In and Cloud Firestore operate on Firebase's Spark (free) tier within quotas. **Firebase Storage** may require upgrading to the Blaze (pay-as-you-go) plan depending on regional project policy; if unpaid/blocked, **Cloudflare R2** or **Supabase Storage** (free tiers) via signed upload URLs from `/api/storage/presign` is the designated zero-cost alternative. Never auto-activate paid billing.
2. **Payment Configuration:** `[redacted contact]` is an unverified phone contact. Real UPI collection requires a confirmed merchant/recipient VPA (`@bank`), and card/net-banking require future RBI-compliant gateway onboarding.
3. **Optional Gemini AI (`GEMINI_API_KEY`):** Enhances item classification and listing descriptions via `/api/ai/classify`, but the entire platform must function with zero degradation if `GEMINI_API_KEY` is absent. AI never certifies electrical/battery safety or item valuation.
4. **Commercial Operations Gate:** Live operations in Jabalpur require legal entity registration, partner verification agreements, and privacy policy publication before onboarding real citizens or scrap dealers.
5. **Map & Browser Limits:** OpenStreetMap/Nominatim usage is subject to public tile/rate-limit policies; 165 FPS rendering depends on client hardware and browser compositor support.
