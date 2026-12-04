# Requirements traceability matrix

The first table groups the original Antigravity blueprint by numbered section. The P1 table maps each original section to code and evidence. Later requirements take precedence, especially the P3 removal of public demonstration data. Fixture and emulator evidence is scoped to those environments.

## Original Antigravity blueprint

| ID | Original requirement | Implementation and evidence | Verdict | Corrective action |
| --- | --- | --- | --- | --- |
| P0-01 | Genuine Jabalpur circular coordination | HomePage, production Chromium | PARTIAL | Deploy to Vercel and onboard verified partners. |
| P0-02 | Six services, approved materials, marketplace and staged commercial enablement | ServicesPage and production route regression, payment options | PARTIAL | Verify service-specific handling with real partners. |
| P0-03 | Authorities for citizen, collector, partner and administrator | Protected Firestore role documents and emulator assignment checks | PARTIAL | Stage full organization and staff provisioning. |
| P0-04 | Category eligibility and hazardous-material guidance | ServicesPage, checkout schema, category UI | PARTIAL | Verify actual partner acceptance rules for all categories. |
| P0-05 | Sixteen lifecycle stages and integrity | lifecycle.ts, OrderDetailPage, role consoles, exclusive-slot emulator test | PARTIAL | Verify all transitions, assignments and outcome writes end to end. |
| P0-06 | Firebase Google identity and authorization | Firebase SDK, Firestore RBAC, private route gates | EXTERNALLY BLOCKED | Configure staging project, provider and hostname. |
| P0-07 | Persistent domain records and separated private data | Firestore and Storage emulators, owner and organization reads | PARTIAL | Expand isolated persistence and deletion coverage. |
| P0-08 | Camera and sanitized persistent media | Chromium fake webcam, staged publication and evidence emulator tests | PARTIAL | Test physical devices and Storage delivery in staging. |
| P0-09 | Explicit GPS, map and structured manual selection | Geo emulation, permission and keyboard tests; map endpoint HTTP 200 from cloud | PARTIAL | Verify map delivery and geolocation at the final URL. |
| P0-10 | Honest UPI and cash, no card secrets | Checkout, UPI gating, rules and payment unit tests | PARTIAL | Confirm recipient VPA and consent-based payout access. |
| P0-11 | Organic editorial branding | P3 responsive screenshots and self-hosted fonts | PASS | — |
| P0-12 | Mobile, tablet and desktop responsiveness | Multi-width Chromium regressions | PASS | — |
| P0-13 | Native adaptive motion and reduced motion | CSS motion and Playwright, no persistent frame timer | NOT TESTED | Measure real refresh-rate devices. |
| P0-14 | Security and privacy boundaries | Rules emulator checks, fixture exclusion, auth-gated optional AI | PARTIAL | Verify staged role matrix and legacy token cleanup. |
| P0-15 | Vercel deployment, persistent configuration and performance | Vercel config, local production checks, Lighthouse | EXTERNALLY BLOCKED | Connect authorized Vercel project and verify the exact deployed commit. |
| P0-16 | Acceptance verification and independent sessions | Unit, Chromium and emulator suites | PARTIAL | Complete staged acceptance across accounts and hardware. |
| P0-17 | External readiness and honest limitations | Deployment guide and production report | PARTIAL | Supply Vercel access and an approved staging Firebase project. |

## Original P1 specification

| ID | Original requirement | Implementation | Evidence | Verdict | Corrective action |
| --- | --- | --- | --- | --- | --- |
| P1-01 | Primary mission. Professional circular platform | AppShell, HomePage | Production Chromium and removed-fixture checks | PARTIAL | Deploy publicly and onboard real partners. |
| P1-02 | Development instructions. Preserve the existing application and workflows | Git history, tests/browser | P2 and P3 automated regression | PASS | — |
| P1-03 | Technology stack. Required framework and persistence stack | package.json, Firebase SDK, firebase.emulators.json | Frozen build and isolated Firestore/Storage suite | PASS | — |
| P1-04 | Vercel-first architecture. Vercel-first application and API | vercel.json, api/, server.ts | Local SPA and direct Node handler verification | EXTERNALLY BLOCKED | Link the authorized Vercel project and verify routing. |
| P1-05 | Core service categories. Recycle, e-waste, donation, repair, exchange and sell scrap | ServicesPage, PickupSchedulePage | All six direct routes render and validate category inputs | PARTIAL | Verify each partner-backed workflow in staging. |
| P1-06 | User roles. Citizen, collector, partner and admin privileges | ReLoopContext, firestore.rules, portal pages | Guest browser gates and assigned-organization emulator tests | PARTIAL | Exercise every staff action on staged identities. |
| P1-07 | Google Sign-In. Google sign-in and durable sessions | firebase.ts, ProfileAndSettingsPage, App.tsx | Route and configuration checks; emulator uses synthetic auth contexts | EXTERNALLY BLOCKED | Configure Google provider, final hostname and a staging app. |
| P1-08 | Genuine persistent database. Persistent profiles and domain records | ReLoopContext, firestore.rules | Emulator exercises profiles, addresses, payouts, listings, saves and pickups | PARTIAL | Expand cross-session coverage to all record types. |
| P1-09 | Working camera system. Desktop/mobile camera preview, switching and cleanup | CameraImageUploader | Simulated capture, retake, permission and file fallback | PARTIAL | Test physical front and rear cameras. |
| P1-10 | Functional image upload. Validated, compressed image uploads | CameraImageUploader, storage.ts | Chromium catches invalid media and recovers; emulator validates Storage access | PARTIAL | Verify live transient failure, retry and cancellation. |
| P1-11 | Persistent object storage. Persistent object storage and scoped access | storage.rules, storage.ts, SafeImage | Emulator verifies unpublished/published photos and assigned evidence access | PARTIAL | Enable and test the authorized bucket and CORS. |
| P1-12 | Image persistence acceptance test. Image persistence acceptance workflow | tests/integration/firebase.test.ts | Independent emulator identity contexts recover publication data and photo metadata | PARTIAL | Run through real browser upload and independent-session image retrieval. |
| P1-13 | GPS and location system. GPS/map/manual address, saved addresses, privacy | LocationPicker, LeafletMapCanvas, rules | Simulated GPS success and denial, keyboard pin and owner address read | PARTIAL | Verify mobile hardware and public tiles at the deployed URL. |
| P1-14 | Marketplace and item listings. Listing create/edit/delete, filters and saved items | CreateListingPage, ListingDetailPage, MarketplacePage | Fixture workflow, URL filter regression, owner writes and bookmark persistence | PARTIAL | Exercise gallery replacement and public catalog on signed-out staging. |
| P1-15 | Collection partner discovery. Verified partner directory and service areas | PartnersPage, firestore.rules | Guest query is filtered to verified genuine records | PARTIAL | Onboard active real partner records. |
| P1-16 | Pickup scheduling. Pickup booking and exclusive slot availability | PickupSchedulePage, ReLoopContext, firestore.rules | Atomic reservation and conflicting-slot emulator scenario | PARTIAL | Verify local business availability and approved partners. |
| P1-17 | Collection lifecycle. Complete lifecycle with assignments and final outcomes | lifecycle.ts, firestore.rules, OrderDetailPage, portals | Transition unit tests and atomic reschedule integration | PARTIAL | Test the full lifecycle with separate participants. |
| P1-18 | Collection tracking. Collection tracking and protected history | OrdersPage, OrderDetailPage, Firestore events | Protected browser route and emulator order/participant retrieval | PARTIAL | Verify event refresh and assignments on live staging. |
| P1-19 | Payment architecture — limited scope. Limited payment options and no credential fields | PickupSchedulePage, schemas | Five choices visible in fixture checkout with gateways unavailable | PASS | — |
| P1-20 | External UPI payment initiation. External UPI only after agreed amount and recipient confirmation | payments.ts, UpiQrCard, OrderDetailPage | Deployment flags disabled; helper tests exercise eligibility | EXTERNALLY BLOCKED | Verify approved VPA and staging handoff without a real transfer. |
| P1-21 | Citizen UPI linking. Private masked UPI payout settings | ProfileAndSettingsPage, firestore.rules | Emulator owner persistence and unrelated-account denial | PARTIAL | Consent-based payer disclosure is pending. |
| P1-22 | Payment integrity and transaction records. Payment direction and honest reconciliation records | payments.ts, ReLoopContext, externalPaymentRecords rules | Type checks and rules integration | PARTIAL | Run full staged financial lifecycle with synthetic amounts. |
| P1-23 | Scrap pricing system. Partner-configured indicative scrap pricing | HomePage, ServicesPage, PickupSchedulePage | Empty state for no rates; fixture rate rendering | PARTIAL | Verify organization price management and real rates. |
| P1-24 | Environmental impact dashboard. Measured environmental ledger | DashboardAndImpactPage, impact.ts | Unit tests distinguish collected and verified recycling | PASS | — |
| P1-25 | Notifications. Notifications and state changes | ReLoopContext, NotificationsAndSavedPage | Pickup transaction creates a persistent inbox entry | PARTIAL | Broaden event coverage and cross-session notification tests. |
| P1-26 | Optional AI assistance. Optional authenticated AI assistance | api/ai/classify.ts, aiAccess.ts | Production test verifies default unavailability | PARTIAL | Verify signed staging calls and quotas before opting in. |
| P1-27 | Application routes. Direct routes and protected destinations | App.tsx, vercel.json | Production browser public, account and staff paths | PASS | — |
| P1-28 | Visual identity — Organic Luxury. Organic visual identity | index.css, AppShell, brand assets | Reviewed Chromium production screenshots | PASS | — |
| P1-29 | Flagship homepage. Flagship homepage with service discovery | HomePage | Production browser tests and Lighthouse | PASS | — |
| P1-30 | Mobile UI and UX. Mobile navigation, actions and safe layout | AppShell, index.css | Eight viewport widths and narrow checkout | PARTIAL | Physical mobile browser verification. |
| P1-31 | Laptop and desktop UI and UX. Desktop layout and efficient navigation | AppShell, MarketplacePage | Desktop, tablet and mobile screenshots | PASS | — |
| P1-32 | Adaptive refresh-rate architecture. Adaptive native refresh scheduling | motion.ts, index.css | No permanent custom render loop | NOT TESTED | Verify actual 90–165 Hz devices. |
| P1-33 | Motion and transitions. Interruptible transitions and reduced motion | App.tsx, index.css, MediaDialog | Keyboard dismissal and browser navigation tests | PARTIAL | Quantify shared-element and high-refresh behavior. |
| P1-34 | Performance engineering. Initial transfer, main thread and responsive assets | vite.config.ts, HomePage | Local Lighthouse and compressed build assets | PARTIAL | Collect field INP on a live deployment. |
| P1-35 | Accessibility. Keyboard, reduced motion and accessible content | AppShell, MediaDialog, tests/browser | Automated accessibility and focused interaction tests | PARTIAL | Audit all routes with assistive technology. |
| P1-36 | Hindi and English. Hindi/English with preserved state | translations.ts, ReLoopContext | Home and marketplace language paths and layout checked | PARTIAL | Complete remaining forms, policy copy and staff localization. |
| P1-37 | PWA and offline functionality. PWA and private offline drafts | vite.config.ts, drafts.ts | Manifest, separate caches and draft recovery tested | PARTIAL | Test device install and a deployed service-worker upgrade. |
| P1-38 | Security architecture. Access control, private addresses/payouts, safe images | firestore.rules, storage.rules, aiAccess.ts | Rules emulator owner/organization isolation plus production route guards | PARTIAL | Staging review of historical Storage download tokens and full role coverage. |
| P1-39 | Public demonstration and live operation. Public demo treatment superseded by P3 | vite.config.ts, ReLoopContext, production.spec.ts | Production empty states, no fixture controls/assets, fixture-only test build | PASS | — |
| P1-40 | Backend API design. Bounded non-secret production API | server.ts, api/, server/handlers | Health/API local checks; AI disabled by default | PARTIAL | Confirm Vercel runtime and enabled provider behavior. |
| P1-41 | Environment configuration. Environment and secret handling | env example, deployment docs | Public production build has no service credentials | PASS | — |
| P1-42 | Repository architecture. Maintainable repository structure | src/, server/, docs/, tests/ | Blueprint and P1 prompts moved out of public bundle | PASS | — |
| P1-43 | Build system and CI. Build system and CI | package-lock.json, .github/workflows/ci.yml | Frozen install, TypeScript, rule lint, tests, build | PASS | — |
| P1-44 | Automated testing. Automated verification | tests/unit, tests/browser, tests/integration | Unit, Chromium and Firestore/Storage emulators | PARTIAL | Run additional browser engines and full domain sequence. |
| P1-45 | Mandatory end-to-end acceptance workflow. End-to-end acceptance flow | tests/browser and integration | Isolated representative workflows | PARTIAL | Run the complete cross-role lifecycle on staging. |
| P1-46 | Persistence acceptance tests. Persistence acceptance tests | tests/integration/firebase.test.ts | Separate emulator buyer and account contexts, Firestore and Storage | PARTIAL | Verify production provider config and account-wide cleanup. |
| P1-47 | Vercel deployment preparation. Public Vercel release preparation | vercel.json, DEPLOYMENT.md | Production-compatible Express startup and local runtime tests | EXTERNALLY BLOCKED | Authorize Vercel and check actual public hostname. |
| P1-48 | Mandatory final quality cycle. Correction and regression cycle | Git commits and test commands | Reproduced baseline, corrected failing emulator/browser scenarios, reran checks | PASS | — |
| P1-49 | Final implementation report. Implementation report and traceability | P3_FINAL_PRODUCTION_REPORT.md, this matrix | Documents contain independent verdicts and release gates | PASS | — |
| P1-50 | Final directive. Production-ready repository and genuine operations | PR #1, P3_FINAL_PRODUCTION_REPORT.md | Public-safe software and independently tested foundations | PARTIAL | Deploy and verify genuine live operations. |

## Antigravity collection lifecycle

| ID | Original stage | Implementation | Verification | Verdict | Corrective action |
| --- | --- | --- | --- | --- | --- |
| LC-01 | Choose a service | PickupSchedulePage, service schema | Browser enters checkout by category | PASS | — |
| LC-02 | Enter details, condition and quantity | PickupSchedulePage, CreateListingPage | Item fields exercised in Chromium | PARTIAL | Add condition and unit-quantity capture to pickup where required. |
| LC-03 | Capture and persist photos | CameraImageUploader, Storage rules | Simulated capture, ownership and publication checks | PARTIAL | Verify actual mobile hardware and a staging bucket. |
| LC-04 | Choose GPS, map or manual address | LocationPicker | Browser GPS, denial, keyboard selection and street entry | PASS | Verify deployed maps separately. |
| LC-05 | Choose a verified service partner | Partner directory, Firestore create rules | Admission requires active, verified, available partner | PARTIAL | Stage with real partner records. |
| LC-06 | Choose an available slot | PickupSchedulePage, reservation transaction | Emulator conflict, reschedule and cancellation | PASS | — |
| LC-07 | Review indicative pricing | PickupSchedulePage, lifecycle pricing helper | Checkout regression and integer-price tests | PASS | — |
| LC-08 | Select payment or payout method | Checkout and profile settings | Browser payment controls and private payout persistence | PASS | — |
| LC-09 | Register request with durable state | ReLoopContext, Firestore rules | Independent emulator read, slot and private location | PASS | — |
| LC-10 | Accept or reject request | CollectorPortalPage, PartnerPortalPage | Source supports staff acceptance and partner rejection | PARTIAL | Verify collector rejection policy and notifications. |
| LC-11 | Update travel and arrival progress | CollectorPortalPage and lifecycle rules | Role transition unit checks | PARTIAL | Test admitted transitions across live collector sessions. |
| LC-12 | Record actual quantities and verified weights | CollectorPortalPage, lifecycle rules | Source requires measured weight for a weight update | PARTIAL | Add explicit measured unit quantities where weight is insufficient. |
| LC-13 | Propose and accept final price | PartnerPortalPage, OrderDetailPage, Firestore rules | Printed order values and same-price rule boundary | PARTIAL | Run two-role proposal and acceptance end to end. |
| LC-14 | Record external payment honestly | UpiQrCard, payment transaction, Firestore rules | Emulator requires linked record and assigned reconciliation | PARTIAL | Confirm approved VPA and verify the device handoff without making a transfer. |
| LC-15 | Document handover | CollectorPortalPage and lifecycle events | Event-bound lifecycle writes and role tests | PARTIAL | Test exact handover state and evidence at staging. |
| LC-16 | Record processing outcome and complete | PartnerPortalPage, impact.ts, lifecycle rules | Verified-recycling metrics tests | PARTIAL | Exercise every outcome with staged partner identities. |
