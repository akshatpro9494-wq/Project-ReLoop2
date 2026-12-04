# ReLoop — Waste Less. Live Better.

Circular resource recovery, repair, donation, and verified scrap logistics starting in **Jabalpur, Madhya Pradesh**.

## Core Capabilities
- **6 Circular Services**: Recycle, E-Waste (with isolated lithium battery safety), Donate, Repair, Exchange, and Sell Scrap.
- **Role-Based Portals**: Citizen, Collector, Partner, and Administrator portals backed by Cloud Firestore security rules (`/admins/{uid}`, `/staff/{uid}`) plus an isolated Public Demonstration Mode.
- **MediaDevices Camera + Upload**: Live webcam capture (`facingMode: { ideal: "environment" }`), retake, track cleanup on unmount, drag-and-drop upload, in-browser EXIF/GPS stripping, and Firebase Storage persistence.
- **3-Mode Jabalpur Location Picker**: Explicit geolocation trigger, lazy-loaded Leaflet OpenStreetMap pin picker centered on `[23.1815, 79.9864]`, and manual/saved private addresses.
- **Honest Payment & Lifecycle Accounting**: Separates indicative estimates from verified post-weighing prices, supports private citizen UPI payout preferences (`/settings/payouts`), and enforces manual reconciliation rather than fabricated payment confirmation.
- **Bilingual UI & PWA**: Full English and Hindi (`हिन्दी`) switcher, Service Worker caching, and IndexedDB local draft persistence.

## Local development

Use Node.js 24 and npm. The public build opens for browsing without Firebase configuration. Account and booking actions require authorized Firebase services.

```bash
npm ci
npm run dev
```

The app and `/api/health` use port 3000 by default. Configure the Firebase Web SDK variables in a private local `.env` for development with a project you are authorized to use.

## Verification

```bash
npm run lint
npm run lint:rules
npm test
npm run build
npx playwright install chromium
npm run test:browser
npx --yes firebase-tools@15.38.1 emulators:exec --config firebase.emulators.json --project demo-reloop-p3 --only firestore,storage "npm run test:integration"
```

Playwright runs the production build and a separate local-only fixture build. Set `RELOOP_CHROMIUM_PATH` to use an installed Chromium. The integration suite uses Java 21 and a synthetic emulator project. To serve the public production build interactively, run `NODE_ENV=production npm start`.

See [deployment configuration](docs/DEPLOYMENT.md), [blueprint traceability](docs/REQUIREMENTS_TRACEABILITY_MATRIX.md), and the [P3 production report](docs/P3_FINAL_PRODUCTION_REPORT.md).
