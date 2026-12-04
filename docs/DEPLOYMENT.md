# ReLoop deployment

## Public Vercel release

1. Sign in with the Vercel account that owns ReLoop. Open the existing project for `akshatpro9494-wq/Project-ReLoop` if it is already connected. Otherwise import that repository under **Add New → Project**. Use `reloop` if the project hostname is available.
2. Set the production branch to `main`, the framework to Vite, and the Node runtime to 24.x. The install command is `npm ci`, the build command is `npm run build`, and the output directory is `dist`. These settings are also checked into `vercel.json`. Only use the normal production build for hosting.
3. Keep the live collection, listing and UPI variables disabled until the corresponding services have been verified and approved. The anonymous production experience works with no account configuration. In **Settings → Deployment Protection**, verify that the production deployment permits anonymous visitors.
4. Deploy the intended `main` revision. Inspect the deployment's Git commit and test the public HTTPS alias without a Vercel session. Verify `/`, all six service paths, `/marketplace`, `/login`, `/api/health`, `/manifest.webmanifest`, and a public image. An API request to an unknown endpoint should return 404.

The CLI alternative for an authorized owner is to link the checkout to the existing project and run `vercel deploy --prod` from the verified `main` revision. A temporary anonymous deployment does not establish project ownership or the final hostname.

## Firebase staging and production

1. Confirm the Firebase project ID and copy the **Web app SDK configuration** into `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_APP_ID`. These are public SDK values. Supply `VITE_FIREBASE_FIRESTORE_DATABASE_ID` for an authorized named Firestore database. The client otherwise selects `(default)`. Check the chosen target in `firebase.json` before any deployment.
2. Enable **Firebase Console → Authentication → Sign-in method → Google** and set the project support email. The owner adds the exact verified Vercel alias, without a protocol or path, under **Authentication → Settings → Authorized domains → Add domain**. Separately authorize any intentional preview host. Use an isolated staging project for test accounts.
3. Deploy Firestore rules and indexes only to the selected project and database. Firebase Storage checks on published listings and assigned evidence use Firestore cross-service reads from **`(default)`**. Use that database for managed photos or validate a different storage authorization architecture for a named database. Photos are disabled for a named database in the current client. Test bucket CORS for authenticated blob reads, then configure `VITE_FIREBASE_STORAGE_BUCKET`. A bucket, billing eligibility and cross-service rules access require the project owner's approval.
4. Provision administrators out of band at `/admins/{uid}`. Provision collector and partner staff at `/staff/{uid}` with `role`, `active: true`, and the assigned `partnerId`. Use verified, active organizations and actual service areas and times. A partner's operator must own the partner record to update its directory settings.
5. Only after staging verification, create or update `/settings/operational` with the approved flags and then enable the matching Vercel environment variables. Firestore independently requires the relevant setting to permit new listings, booking reservations, and external UPI initiation. No live gates are enabled by the checked-in defaults.
6. Real UPI handoff also requires a VPA, recipient name and matching verified partner ID in `VITE_CONFIRMED_UPI_VPA`, `VITE_CONFIRMED_UPI_NAME` and `VITE_CONFIRMED_UPI_PARTNER_ID`. The operator verifies recipient ownership and final agreed amounts before enablement. Credit, debit and net banking require an authorized provider. Keep testing financial operations on isolated fixtures with no real transfers.

New photo records reference scoped object paths. Anonymous gallery reads require a published listing that references the exact object. Collection evidence is available to its owner and assigned staff through Firebase Storage rules. Audit historical object download tokens and orphaned objects before enabling an existing bucket.

The optional description assistant is disabled by default. Opt-in requires `RELOOP_ENABLE_AI=true`, server-only `GEMINI_API_KEY`, and verified Firebase identity tokens. If enabled, verify Google public signing-key access and configure provider quotas. The map defaults to `https://tile.openstreetmap.org/{z}/{x}/{y}.png`. Follow the tile provider's usage and attribution requirements.

## Local staging verification

Run the committed unit and browser checks, then run Firestore and Storage against the isolated emulator project in [the README](../README.md). Firebase service credentials and paid resources are unnecessary for that suite. Test authorization, session restoration, live bucket retrieval, policies governing data retention, and both assigned and unrelated accounts separately on approved staging.
