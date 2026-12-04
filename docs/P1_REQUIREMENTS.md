# RELOOP v1.0 — P1
## Complete Full-Stack Circular Economy Platform

## 1. Primary mission

Act as a multidisciplinary senior engineering team comprising software architects, frontend engineers, backend engineers, database engineers, security engineers, product designers and quality assurance engineers.

Build a complete, genuinely functional circular economy platform named **ReLoop**.

Tagline:

**Waste Less. Live Better.**

Initial operating region: Jabalpur, Madhya Pradesh, India.

ReLoop connects citizens, scrap dealers, collectors, authorized recyclers, repair technicians, refurbishment centres and NGOs through a unified digital platform.

The objective is to make responsible recycling, repair, donation, reuse, exchange and scrap collection convenient.

Combine the convenience of a modern marketplace, the tracking experience of a premium logistics application and the elegance of a contemporary environmental technology brand.

This must not be a static website, frontend-only prototype or collection of disconnected interfaces.

Implement the complete integrated application.

Do not impose arbitrary source-code length restrictions or sacrifice functionality, maintainability, security or performance to reduce code length.

## 2. Development instructions

Read the attached `RELOOP_BLUEPRINT.md` generated during the Antigravity architecture phase.

Use it as an architectural reference.

This master specification takes precedence wherever requirements conflict.

If the blueprint is unavailable, continue using this specification.

The workspace may initially be empty. Create the entire application from scratch where necessary.

Internally divide development into logical phases:

1. Architecture and infrastructure.
2. Design system.
3. Authentication and database.
4. Citizen marketplace.
5. Camera and image storage.
6. GPS and location selection.
7. Pickup and collection management.
8. Payment-method selection and UPI linking.
9. Collector and partner portals.
10. Administration.
11. Environmental analytics.
12. Security and privacy.
13. Testing and deployment preparation.

Do not request approval after every phase.

Maintain `docs/PROGRESS.md` containing implemented, verified, incomplete and externally blocked requirements.

Do not stop after generating the homepage.

## 3. Technology stack

Preferred technologies:

- React.
- TypeScript with strict type checking.
- Vite.
- Tailwind CSS.
- React Router.
- Lucide React.
- Motion.
- CSS animations and Web Animations API.
- Firebase Authentication.
- Cloud Firestore.
- Firebase Admin SDK where server-side access is required.
- Firebase Storage or compatible persistent object storage.
- Browser MediaDevices API.
- Browser Geolocation API.
- Leaflet or an appropriate lightweight mapping library.
- Zod.
- IndexedDB.
- PWA and service workers.
- Vitest or Node.js test runner.
- Playwright.
- GitHub Actions.
- Vercel-compatible serverless APIs.

Use stable, mutually compatible dependency versions.

Use one authoritative dependency lockfile.

Use a package-manager version that actually supports the generated lockfile format.

Use a Vercel-supported Node.js LTS runtime.

Do not introduce unnecessary dependencies or mandatory paid services.

Gemini integration must remain optional.

## 4. Vercel-first architecture

Vercel compatibility is a foundational engineering requirement.

The application must operate independently of Google AI Studio after export to GitHub.

For React and Vite:

- Build frontend assets into `dist/`.
- Implement backend operations using Vercel-compatible serverless handlers.
- Use relative API URLs.
- Configure correct SPA fallback routing.
- Ensure API routes are excluded from frontend rewrites.
- Support direct navigation to nested routes.
- Preserve correct static asset paths.
- Verify Node.js and ESM module compatibility.
- Include required server runtime dependencies.
- Verify that serverless functions can locate required configuration files.

Do not depend on:

- Hardcoded localhost URLs.
- AI Studio-specific infrastructure.
- Persistent local server files.
- Process-local Maps or arrays for production records.
- Temporary image storage.
- Permanently running Express listeners inside serverless functions.
- An active AI Studio browser session.

Ensure Firebase, image storage, camera access, geolocation and external UPI initiation work correctly in an HTTPS deployment.

A successful Vite build alone does not prove Vercel compatibility.

## 5. Core service categories

Implement six primary services.

### Recycle

Support recyclable materials including:

- Paper.
- Cardboard.
- Plastic.
- Glass.
- Metal.
- Other accepted recyclable materials.

Allow quantity estimation, material selection, pickup scheduling and documented recycling outcomes.

### E-waste

Support:

- Smartphones.
- Laptops.
- Desktop computers.
- Monitors.
- Computer accessories.
- Electronic appliances.
- Batteries.
- Other electronic equipment.

Provide responsible disposal guidance and data-erasure reminders.

Route hazardous or damaged electronic materials only to appropriately equipped and authorized partners.

Do not encourage ordinary collectors to handle leaking, swollen or damaged batteries.

### Donate

Support donations of:

- Books.
- Clothes.
- Furniture.
- Functional electronics.
- Household items.
- Other accepted reusable goods.

Allow participating organizations to accept or decline donations.

Track donation handover and receipt.

### Repair

Connect citizens with participating repair technicians.

Support:

- Item description.
- Reported defect.
- Photographs.
- Inspection requests.
- Indicative quotations.
- Appointment scheduling.
- Repair status.
- Completion confirmation.

Do not guarantee repairability from photographs.

### Exchange

Implement community listings for reusable goods.

Support:

- Item listings.
- Photographs.
- Condition.
- Category.
- General locality.
- Exchange preferences.
- Requests.
- Acceptance or rejection.
- Completion confirmation.

Protect private addresses and contact information.

### Sell Scrap

Allow citizens to sell accepted recyclable materials.

Support:

- Material categories.
- Estimated weight.
- Indicative price per unit.
- Estimated total value.
- Pickup scheduling.
- Actual measured weight.
- Final agreed price.
- Linked UPI payout details.
- External payment reconciliation.

Clearly distinguish estimated prices from final agreed prices.

## 6. User roles

Implement four dedicated portals.

### Citizen portal

Citizens can:

- Browse services.
- Sign in using Google.
- Create and manage listings.
- Capture and upload photographs.
- Select pickup locations.
- Save addresses.
- Request collection.
- Select collection partners.
- Track pickups.
- Link and manage UPI IDs.
- Select payment methods.
- View externally reported payment records.
- Manage donations, repair requests and exchanges.
- View environmental contributions.
- Manage profile and privacy settings.

### Collector portal

Authorized collectors can:

- Review eligible collection requests.
- Accept or decline requests.
- Manage schedules.
- View authorized pickup information.
- Update collection progress.
- Record collected quantities.
- Record actual measured weights.
- Submit collection evidence.
- Document material handover.
- Report collection problems.

### Partner portal

Authorized recyclers, scrap dealers, repair centres and NGOs can:

- Manage accepted material categories.
- Configure indicative pricing.
- Configure service areas.
- Manage availability.
- Review collection requests.
- Manage inventory.
- Record material receipt.
- Record repair, donation, resale, reuse or recycling outcomes.
- Review authorized external payment information.
- Manage relevant disputes.

### Administrator portal

Authorized administrators can:

- Review partner applications.
- Manage roles and permissions.
- Moderate listings.
- Review collection activity.
- Manage service categories.
- Review payment disputes.
- Review environmental statistics.
- Inspect audit history.
- Suspend abusive accounts.
- Manage operational configuration.

Never allow ordinary users to grant themselves privileged roles.

Do not hardcode personal email addresses as permanent administrator bypasses.

Implement explicit, auditable administrator provisioning.

## 7. Google Sign-In

Implement genuine Firebase Google Authentication.

Support:

- Google Sign-In.
- Sign-out.
- Session restoration.
- Authentication loading states.
- Expired-session recovery.
- Authentication errors.
- Protected routes.
- Persistent user profiles.
- Cross-device account access.
- Account deletion workflows.

Create a user profile upon successful authenticated registration.

Repeated sign-in must restore the existing profile rather than creating duplicate accounts.

Verify identity tokens server-side for backend operations requiring authentication.

Use a protected staff and partner registry for privileged authorization.

Do not trust roles supplied by browser state.

Provide actionable handling for Firebase `auth/unauthorized-domain` errors.

Document the exact Firebase Authorized Domains configuration required for the deployed Vercel hostname.

Do not fabricate successful authentication.

## 8. Genuine persistent database

Use actual Cloud Firestore persistence.

Suggested collections:

- `users`
- `privateUserProfiles`
- `staff`
- `partners`
- `partnerApplications`
- `serviceCategories`
- `listings`
- `listingImages`
- `pickupRequests`
- `pickupEvents`
- `savedAddresses`
- `availabilitySlots`
- `materialPricing`
- `weightRecords`
- `externalPaymentRecords`
- `privatePayoutProfiles`
- `donations`
- `repairRequests`
- `exchangeRequests`
- `materialHandoverRecords`
- `processingOutcomes`
- `notifications`
- `environmentalRecords`
- `disputes`
- `auditLogs`
- `idempotencyKeys`
- `settings`

Adapt the data model appropriately.

Use:

- Server-generated timestamps.
- Validated document structures.
- Stable identifiers.
- Bounded queries.
- Appropriate Firestore indexes.
- Cursor-based pagination.
- Transactions or equivalent atomic operations.
- Optimistic revision checks.
- Idempotency protection.

Separate private user information from public listing projections.

Never store UPI IDs, private addresses or sensitive contact information inside publicly readable documents.

Do not substitute an in-memory database for Firestore.

Demonstration data must be isolated and explicitly labelled.

## 9. Working camera system

Camera capture is a mandatory functional requirement.

Do not implement a decorative camera button that merely opens a standard file picker on every device.

Use the browser MediaDevices API for genuine live camera capture.

### Desktop and laptop

Support:

- Integrated laptop webcams.
- External USB webcams.
- Live camera preview.
- Camera selection where multiple devices exist.
- Capture button.
- Retake.
- Captured-image preview.
- Confirmation.
- Camera permission handling.
- No-camera fallback.

Use the available camera rather than requesting an unsupported rear-facing camera on desktop devices.

### Smartphones and tablets

Prefer the rear-facing camera using a nonmandatory constraint such as:

```typescript
facingMode: { ideal: "environment" }
```

Support:

- Rear-camera preference.
- Live preview.
- Camera switching where supported.
- Image capture.
- Retake.
- Preview and confirmation.
- Native image-capture fallback.

Use appropriate mobile video attributes, including `playsInline`, where required.

Do not assume every device has multiple cameras.

### Camera lifecycle

Request permission only after explicit user interaction.

Handle:

- Permission denied.
- No available camera.
- Camera already in use.
- Unsupported browser.
- Hardware errors.
- Device switching.
- Insecure connection.

Stop all camera media tracks when:

- The user closes the camera.
- Capture is completed and preview is no longer required.
- The component unmounts.
- The user navigates away.

Never record video continuously or access the camera in the background.

## 10. Functional image upload

Implement complete image management.

Support:

- Camera photographs.
- Gallery selection.
- Multiple file uploads.
- Desktop drag-and-drop.
- Image previews.
- Image removal.
- Image replacement.
- Upload progress.
- Upload cancellation.
- Failed-upload retry.

Provide a polished image-upload component with distinct Camera and Upload Files actions.

Validate actual file contents, image dimensions, file size and supported formats.

Prefer JPEG, PNG and WebP.

Handle unsupported image formats with clear instructions or safe conversion where supported.

Compress photographs appropriately before upload.

Remove unnecessary EXIF and embedded GPS metadata through safe image re-encoding.

Generate optimized thumbnails where practical.

Avoid blocking the main thread during expensive image processing.

Do not store large base64 image strings directly in Firestore.

Revoke temporary browser object URLs when no longer required.

## 11. Persistent object storage

This is a non-negotiable engineering requirement.

Use genuine persistent object storage for uploaded photographs.

Preferred provider: Firebase Storage.

If Firebase Storage cannot be activated without billing or unavailable credentials, implement a clean provider abstraction and support an appropriate alternative such as Supabase Storage or another compatible object-storage service.

Do not automatically purchase services or enable billing.

If no configured storage provider is available, report the feature as externally blocked and present an honest unavailable state.

Do not pretend that a browser preview constitutes a successful upload.

Implement:

- Authenticated upload.
- Object ownership.
- Unique object identifiers.
- Secure object paths.
- Access restrictions.
- Authorized retrieval.
- Public listing image moderation.
- Private collection evidence.
- Image deletion.
- Orphaned-upload cleanup.
- Upload-reference persistence in Firestore.

Do not expose storage administrator credentials to the browser.

Private evidence must remain inaccessible to unrelated users.

Public listing images may be publicly displayed only through an intentional publication process.

Document any required storage rules, bucket configuration, CORS configuration and environment variables.

## 12. Image persistence acceptance test

Execute a genuine persistence test using isolated test accounts and storage.

1. Sign in.
2. Select or capture a test photograph.
3. Compress and upload the photograph.
4. Confirm successful object-storage acknowledgement.
5. Persist its reference in Firestore.
6. Refresh the application.
7. Retrieve and display the original uploaded image.
8. Open an independent browser session.
9. Sign in to the same test account.
10. Retrieve the uploaded image again.
11. Verify that unrelated users cannot access private images.
12. Delete the image through an authorized operation.
13. Verify that its object and database references are correctly handled.

Do not classify image persistence as PASS if only local previews or temporary browser storage were tested.

Actual camera hardware testing must be separately identified from simulated browser media testing.

## 13. GPS and location system

Implement three equally accessible methods of selecting a collection location.

### Current location

Use `navigator.geolocation.getCurrentPosition()` following explicit user interaction.

Support:

- Loading indicator.
- Latitude and longitude.
- Reported accuracy.
- Permission denial.
- Location timeout.
- Location unavailable.
- Unsupported browser.
- Manual correction.

Do not assume browser geolocation always uses satellite GPS.

Do not request location automatically on initial page load.

### Interactive map

Implement:

- Map pan and zoom.
- Adjustable marker.
- Selected-location confirmation.
- Current-location centering.
- Touch interaction.
- Keyboard-accessible alternatives.
- Optional reverse geocoding.

Use an appropriate OpenStreetMap-based map provider.

Respect attribution, usage limits and caching policies.

Lazy-load map dependencies.

### Manual address

Allow:

- City.
- Locality.
- Street.
- Building or pickup address.
- Nearby landmark.
- Optional collection instructions.

Allow users to save, edit and delete pickup addresses.

Exact pickup locations must remain private.

Public listings should display only a generalized locality.

Only authorized participants involved in a confirmed collection may access the necessary precise pickup information.

Do not continuously track users.

## 14. Marketplace and item listings

Build a functional marketplace.

Support:

- Dedicated service categories.
- Search.
- Material filters.
- Condition filters.
- General locality filters.
- Price filters where applicable.
- Sorting.
- Pagination.
- Listing details.
- Image galleries.
- Saved listings.
- Availability indicators.
- Listing creation.
- Listing editing.
- Listing deletion.
- Moderation.
- Exchange and collection requests.

Each listing should contain relevant fields:

- Title.
- Description.
- Service category.
- Material category.
- Condition.
- Quantity.
- Estimated weight.
- Indicative price.
- Photographs.
- General locality.
- Availability.
- Listing status.

Use validation appropriate to each service.

Avoid requiring irrelevant fields.

Display illustrative listings only when explicitly labelled as fictional demonstration data.

Do not invent verified real sellers or partners.

## 15. Collection partner discovery

Implement a partner directory.

Allow users to discover participating:

- Scrap dealers.
- Collection services.
- Recyclers.
- Repair technicians.
- Refurbishment centres.
- NGOs.

Display relevant verified information:

- Business or organization name.
- Service categories.
- Service area.
- Collection availability.
- Indicative pricing.
- Verification status.
- Customer reviews where legitimately collected.

Support nearby discovery based on explicitly supplied location.

Do not fabricate real-time availability, customer reviews or official authorization.

Partner verification must require an appropriate review process.

Distinguish self-reported partner information from independently verified information.

## 16. Pickup scheduling

Build a complete scheduling workflow.

1. Select service.
2. Add item information.
3. Capture or upload photographs.
4. Select pickup location.
5. Choose a participating partner.
6. Select an available collection slot.
7. Review indicative pricing.
8. Select payment or payout preference.
9. Review request.
10. Confirm booking.

Persist the collection request before displaying successful registration.

Generate a unique opaque reference number.

Prevent accidental duplicate requests.

Use atomic availability reservations where appropriate to prevent double booking.

Support:

- Booking cancellation.
- Rescheduling.
- Partner rejection.
- Expired availability.
- Failed collection.
- Customer disputes.

Do not represent a requested pickup as accepted until a participating collector or partner actually accepts it.

## 17. Collection lifecycle

Implement a validated collection state machine.

Support states equivalent to:

- Draft.
- Requested.
- Awaiting partner acceptance.
- Accepted.
- Scheduled.
- Collector assigned.
- Collector en route.
- Collection attempted.
- Items collected.
- Weight recorded.
- Final price proposed.
- Final price accepted.
- Awaiting external payment where applicable.
- Material handed over.
- Processing in progress.
- Repaired.
- Donated.
- Reused.
- Recycled.
- Completed.
- Cancelled.
- Rejected.
- Disputed.

Payment state must be managed separately from collection state.

Every transition must verify:

- Current state.
- Requested state.
- Authorized actor.
- Record ownership.
- Assigned partner.
- Required evidence.
- Record revision.
- Relevant business rules.

Preserve a protected chronological history.

Do not allow users to arbitrarily edit collection status.

## 18. Collection tracking

Provide a premium tracking interface.

Display:

- Collection reference.
- Service category.
- Item details.
- Participating partner.
- Scheduled slot.
- Latest verified status.
- Chronological timeline.
- Recorded weight.
- Final agreed value where applicable.
- External payment status.
- Material destination.
- Documented processing outcome.

Distinguish:

- Scheduled pickup.
- Collector-reported progress.
- Confirmed collection.
- Processing-centre receipt.
- Actual documented recycling or reuse.

Do not display fabricated live collector GPS positions.

Live vehicle tracking may be added later through an appropriately authorized integration.

## 19. Payment architecture — limited scope

ReLoop must not initially implement a complete payment gateway.

Implement a polished and functional payment-method selection interface.

Supported methods:

- UPI.
- Credit card.
- Debit card.
- Net banking.
- Cash on pickup.

Card and net-banking options should remain visible but clearly indicate that online gateway processing is not yet available.

Do not build fake card-processing forms.

Do not collect:

- Card numbers.
- CVVs.
- UPI PINs.
- Internet banking credentials.
- OTPs.
- Bank passwords.

Do not integrate an unauthorized payment processor.

Do not simulate successful real payments.

## 20. External UPI payment initiation

Where a valid, confirmed recipient UPI ID has been configured, allow the citizen to initiate payment through a compatible external UPI application.

Support:

- Confirmed recipient UPI ID.
- Recipient display name.
- Applicable agreed amount.
- Currency INR.
- Unique transaction reference.
- Description or payment note.

Construct and encode UPI payment requests correctly.

On smartphones, allow opening a compatible installed UPI application.

On desktop, provide an appropriate QR-code or copyable payment-details alternative.

Do not assume every browser or device supports external UPI application links.

The owner's proposed payment contact is documented in the P0 blueprint.

Treat that phone number as an unverified contact, not a validated UPI address.

Do not hardcode the personal contact number into public source code or assume that it maps to a particular UPI ID.

Use administrator-configured and confirmed recipient payment information.

If the destination has not been confirmed, disable actual payment initiation and explain the missing configuration.

Real commercial payment activation requires an eligible, authorized account holder and any necessary commercial arrangements.

## 21. Citizen UPI linking

Implement a dedicated payout-settings interface.

Citizens selling recyclable materials should be able to:

- Add a UPI ID.
- Enter an account-holder display name.
- Edit the UPI ID.
- Remove the UPI ID.
- View a masked UPI ID.
- Select a preferred payout method.

Apply reasonable UPI address-format validation.

Clearly explain that saving a UPI ID is not equivalent to verifying bank-account ownership or linking a bank account through an authorized banking service.

Store payout details in a private, ownership-protected Firestore document.

Do not expose UPI IDs in public listings, analytics, logs or searchable directories.

Only disclose the necessary payout information to an authorized participating payer for an applicable confirmed transaction, with appropriate user consent.

Do not automatically initiate debit requests.

Do not ask users to enter their UPI PIN into ReLoop.

## 22. Payment integrity and transaction records

Separate two financial workflows.

### Citizen pays for a service

Applicable to:

- Paid collection.
- Repair.
- Other agreed service charges.

### Partner pays the citizen

Applicable to:

- Scrap purchases.
- Other agreed material purchases.

Store amounts using integer minor currency units rather than floating-point calculations.

Clearly distinguish:

- Estimated price.
- Proposed price.
- Final agreed amount.
- Payment method selected.
- External payment initiated.
- Payment reported.
- Awaiting verification.
- Manually reconciled.
- Cancelled.
- Disputed.

Opening an external UPI application must never automatically mark an order paid.

A user-provided transaction reference or screenshot is not independently verified payment confirmation.

Manual reconciliation must record the responsible authorized actor, timestamp and evidence reference.

Do not claim bank-verified settlement without an authorized payment integration.

Provide an honest transaction history.

Do not implement a stored-value wallet or retain customer funds.

## 23. Scrap pricing system

Implement configurable indicative material pricing.

Support:

- Price per kilogram.
- Price per unit.
- Material grade.
- Partner-specific pricing.
- Last-updated timestamp.
- Estimated quantity.
- Actual measured quantity.
- Final agreed price.

Provide an interactive scrap value estimator.

Use actual configured partner prices where available.

When no real pricing data exists, use explicitly labelled demonstration rates.

Do not fabricate current Jabalpur scrap-market prices.

Require confirmation of final weight and price before external payment initiation.

Support disputed weights and pricing disagreements.

## 24. Environmental impact dashboard

Implement a personal sustainability dashboard.

Display relevant documented metrics:

- Total material collected.
- Material actually recycled.
- Items donated.
- Items repaired.
- Items reused.
- Completed collections.
- Recorded scrap earnings.
- Material breakdown.
- Monthly sustainability activity.

Use attractive, accessible charts.

Avoid double-counting material across lifecycle stages.

Distinguish collected weight from verified recycling weight.

Estimated carbon-emission reductions must use documented factors and assumptions.

If suitable conversion factors are unavailable, omit the carbon estimate instead of inventing it.

Clearly identify synthetic demonstration statistics.

## 25. Notifications

Implement persistent in-app notifications for:

- Listing requests.
- Partner acceptance or rejection.
- Pickup confirmation.
- Schedule changes.
- Collection progress.
- Weight confirmation.
- Price proposals.
- External payment updates.
- Repair completion.
- Donation receipt.
- Exchange acceptance.
- Material processing outcomes.
- Disputes.

Include read/unread states, timestamps and relevant deep links.

Optional email, SMS or push notifications require appropriate provider configuration and consent.

Do not fabricate message delivery.

## 26. Optional AI assistance

Gemini may provide:

- Image-based item identification.
- Material classification suggestions.
- Repair or donation recommendations.
- Recycling-category suggestions.
- Listing description assistance.
- Missing-information suggestions.

Require appropriate consent before sending user photographs or information to external AI providers.

AI must not independently establish:

- Electrical safety.
- Battery safety.
- Hazardous-material classification with certainty.
- Guaranteed resale value.
- Verified material weight.
- Payment success.
- Partner authorization.

Keep GEMINI_API_KEY server-side.

The entire core application must remain functional without Gemini credentials.

## 27. Application routes

Implement functional public and citizen routes equivalent to:

- `/`
- `/services`
- `/recycle`
- `/e-waste`
- `/donate`
- `/repair`
- `/exchange`
- `/sell-scrap`
- `/marketplace`
- `/listings/:id`
- `/listings/create`
- `/partners`
- `/partners/:id`
- `/pickup`
- `/checkout`
- `/orders`
- `/orders/:id`
- `/track`
- `/dashboard`
- `/impact`
- `/notifications`
- `/saved`
- `/profile`
- `/settings`
- `/settings/addresses`
- `/settings/payouts`
- `/login`
- `/help`
- `/about`
- `/privacy`
- `/terms`

Implement dedicated collector, partner and administrator routes.

Use protected routes where required.

Every visible navigation link must lead to a functioning interface.

Implement a useful not-found page.

## 28. Visual identity — Organic Luxury

Create a premium visual design system.

Design philosophy:

**ORGANIC LUXURY — THE FUTURE OF SUSTAINABLE LIVING**

Core palette:

- Deep Forest: `#163D2B`
- Emerald: `#287A50`
- Soft Lime: `#CDE89A`
- Warm Ivory: `#F7F6EF`
- Earth Brown: `#92785C`
- Charcoal: `#242D28`

Develop accessible tonal variants.

Create an original ReLoop logo inspired by continuity, material recovery and positive environmental change.

Provide:

- Brand wordmark.
- Compact symbol.
- Favicon.
- PWA icons.
- Light and dark variants.

Use:

- Refined modern typography.
- Strong visual hierarchy.
- Generous whitespace.
- Organic geometry.
- Carefully composed illustrations.
- Subtle natural textures.
- Consistent iconography.
- Restrained shadows.
- Beautiful marketplace photography where appropriately licensed or generated and clearly illustrative.

Avoid:

- Generic recycling templates.
- Excessive green gradients.
- Neon styling.
- Overwhelming glassmorphism.
- Repetitive rounded cards.
- Decorative Three.js.
- Heavy video backgrounds.
- Resource-intensive visual effects.

The interface must already feel elegant and modern during P1.

P2 will perform a deeper visual refinement.

## 29. Flagship homepage

Create a sophisticated homepage.

Primary headline:

**Give everything a second life.**

Supporting message:

**Recycle responsibly. Repair thoughtfully. Reuse effortlessly.**

Include:

- ReLoop branding.
- Location context.
- Prominent Schedule a Pickup action.
- Sell Scrap action.
- Six service categories.
- Featured reusable-item listings.
- Participating partner discovery.
- Scrap value estimator.
- Explanation of the circular economy.
- Environmental impact section.
- Collection tracking.
- Sustainability guidance.
- Account access.
- Help and privacy information.

Use lightweight visual storytelling.

Do not bury essential actions under lengthy promotional content.

## 30. Mobile UI and UX

Create a native application-like mobile experience.

Primary bottom navigation:

- Home.
- Explore.
- Pickup.
- Orders.
- Profile.

Implement:

- Thumb-friendly controls.
- Responsive bottom sheets.
- Swipeable category navigation.
- Convenient camera access.
- Simple image capture.
- Easy form progression.
- Accessible map controls.
- Prominent collection actions.
- Convenient payment-method selection.
- Mobile safe-area support.
- Predictable back navigation.
- Stable scroll positions.
- Clear loading and error states.

Optimize for inexpensive Android smartphones as well as flagship devices.

Do not allow fixed navigation to obscure important controls.

## 31. Laptop and desktop UI and UX

Create an independently optimized desktop experience.

Include:

- Refined top navigation.
- Spacious content layouts.
- Multi-column marketplace grids.
- Contextual side panels.
- Desktop webcam capture.
- Drag-and-drop file uploads.
- Accessible keyboard navigation.
- Map-and-list split views.
- Efficient checkout layout.
- Professional collector and partner workspaces.
- Readable administrative dashboards.

Use available screen space intelligently.

The desktop website must not simply be a stretched mobile application.

Support widths of:

320, 360, 390, 768, 1024, 1440, 1920 and 2560 pixels.

Prevent horizontal overflow and text clipping.

## 32. Adaptive refresh-rate architecture

Create a centralized, lightweight motion system.

Support effective browser refresh rates corresponding to:

- 60 Hz.
- 90 Hz.
- 120 Hz.
- 144 Hz.
- 165 Hz.

Default to browser-native display synchronization.

The requested maximum animation target is 165 FPS.

Do not artificially restrict capable displays to 60 FPS.

Use time-based animation progression rather than frame-count-based movement.

For custom animation loops, avoid unnecessary rendering above the requested 165 FPS ceiling.

Do not use expensive continuous refresh-rate detection.

Document that exact display refresh detection and strict frame-rate caps for browser-composited animations cannot be guaranteed on all devices.

Frame-time budgets:

| Refresh rate | Theoretical frame budget |
|---|---|
| 60 Hz | 16.67 ms |
| 90 Hz | 11.11 ms |
| 120 Hz | 8.33 ms |
| 144 Hz | 6.94 ms |
| 165 Hz | 6.06 ms |

These are engineering targets, not measured results.

## 33. Motion and transitions

Implement:

- Seamless route transitions.
- Persistent navigation.
- Shared-element transitions where appropriate.
- Natural spring animations.
- Interruptible motion.
- Tactile button feedback.
- Animated category indicators.
- Smooth image galleries.
- Camera-interface transitions.
- Fluid image previews.
- Gesture-driven bottom sheets.
- Smooth checkout transitions.
- Stable loading skeletons.
- Animated collection timelines.

Prefer compositor-friendly transform and opacity animations.

Avoid:

- Scroll-jacking.
- Fixed-rate JavaScript animation loops.
- React state updates every animation frame.
- Expensive animated blur.
- Continuous decorative motion.
- Forced synchronous layouts.
- Unnecessary GPU activity.

Respect `prefers-reduced-motion`.

Do not delay user interaction until animations finish.

## 34. Performance engineering

Target representative non-map entry routes:

- Lighthouse mobile performance: 95+.
- LCP: ideally 1.8 seconds or better.
- INP: ideally 100 milliseconds or better.
- CLS: ideally 0.05 or better.
- Initial compressed JavaScript: ideally below 150 KB.
- Stable approximately 60 FPS interaction on suitable ordinary devices.
- Higher-refresh-rate support up to the requested 165 FPS target.

Implement:

- Route-level code splitting.
- Lazy-loaded maps.
- Lazy-loaded camera components.
- Selective Firebase imports.
- Lazy-loaded administration and analytics.
- Optimized image formats.
- Responsive images.
- Efficient compression.
- Reserved image dimensions.
- Optimized fonts.
- Bounded database queries.
- Pagination.
- Efficient component rendering.
- Appropriate caching.
- Request cancellation.
- Minimal unnecessary rerenders.

Stop camera and animation resources when not required.

Do not hide bundle warnings by increasing warning thresholds.

Measure actual performance where tooling permits.

## 35. Accessibility

Target WCAG 2.2 AA.

Implement:

- Semantic HTML.
- Accessible headings.
- Keyboard navigation.
- Visible focus indicators.
- Proper form labels.
- Accessible camera controls.
- Screen-reader announcements.
- Clear error messages.
- Appropriate color contrast.
- Accessible dialogs.
- Reduced-motion support.
- Chart alternatives.
- Map alternatives.
- Meaningful image descriptions.
- Primary mobile touch targets of at least 44 × 44 pixels.

Do not communicate important states solely through color.

Support browser zoom and increased text size.

## 36. Hindi and English

Implement complete bilingual support.

Translate:

- Navigation.
- Service categories.
- Listing forms.
- Collection forms.
- Camera controls.
- Location controls.
- Payment-method descriptions.
- Status labels.
- Error messages.
- Notifications.
- Help and privacy information.

Use appropriate Devanagari typography.

Persist the language preference.

Switching language must preserve the current route and incomplete form state.

Do not automatically translate user-authored descriptions without consent.

## 37. PWA and offline functionality

Implement:

- Web application manifest.
- Original application icons.
- Installable experience where supported.
- Public application-shell caching.
- Offline indicators.
- IndexedDB draft storage.
- Listing draft recovery.
- Pickup draft recovery.
- Safe retry handling.
- Cache versioning.

Clearly distinguish:

- Saved locally.
- Upload pending.
- Ready to submit.
- Submitting.
- Submitted.
- Submission failed.

Do not indicate that offline listings or pickup requests have reached the server.

Do not automatically transmit private information or initiate payments when connectivity returns.

Do not cache private authenticated API responses in shared service-worker caches.

Provide local draft deletion and appropriate cleanup on sign-out.

## 38. Security architecture

Address:

- Authentication bypass.
- Broken access control.
- Insecure direct object references.
- Cross-user access.
- Unauthorized partner access.
- Privilege escalation.
- Cross-site scripting.
- Injection.
- Malicious image uploads.
- Excessive request sizes.
- Request flooding.
- Duplicate submissions.
- Payment status manipulation.
- UPI data exposure.
- Precise location exposure.
- Secret leakage.
- Unauthorized audit modification.

Implement deny-by-default Firestore and storage rules.

Validate every privileged operation.

Where Firebase Admin SDK is used, independently enforce ownership and role checks because Admin SDK bypasses client security rules.

Use durable or shared rate limiting where required.

Do not describe process-local rate limiting as distributed protection.

Keep secrets server-side.

Do not log private UPI information, exact pickup addresses or authentication tokens.

Implement appropriate retention, deletion and privacy controls.

## 39. Public demonstration and live operation

Implement explicitly separated environments.

### Development

Use emulators and isolated synthetic fixtures.

### Public demonstration

Allow judges and visitors to explore the complete fictional workflow.

Support synthetic:

- Citizens.
- Listings.
- Collection partners.
- Pickup requests.
- Weight records.
- Price records.
- Payment selections.
- Processing outcomes.
- Environmental statistics.

Isolate demonstration records by session or demonstration account.

Label simulated data prominently.

Do not invite visitors to enter real banking information, personal addresses or sensitive photographs into demonstration workflows.

Do not initiate real external payments using fictional orders.

### Configured live mode

Use genuine authentication, persistent Firestore and configured persistent object storage.

Require appropriate privacy controls, verified partner arrangements and confirmed payment destinations before enabling real commercial collection.

Use explicit feature flags.

Do not silently activate live commercial operations simply because Firebase configuration exists.

Do not mix demonstration records with live records.

## 40. Backend API design

Implement appropriate validated APIs for:

- Health and readiness.
- Categories.
- Public listings.
- Partner discovery.
- User profiles.
- Private payout settings.
- Saved addresses.
- Image uploads.
- Listing management.
- Collection requests.
- Scheduling.
- Status transitions.
- Weight records.
- Price confirmation.
- External payment records.
- Notifications.
- Disputes.
- Administration.
- Optional AI assistance.

Use consistent JSON response formats.

Include unique request identifiers.

Return appropriate HTTP status codes.

Do not expose stack traces, credentials or raw database errors.

Use centralized validation and authorization.

If direct Firebase client operations are used for selected workflows, document the exact security-rule enforcement and test the actual authorization boundaries.

## 41. Environment configuration

Create `.env.example` documenting:

- Application origin.
- Operational mode.
- Firebase public client configuration.
- Firebase project ID.
- Firestore database ID.
- Server-only Firebase Admin credentials where required.
- Object-storage provider configuration.
- Storage credentials where required.
- Map-provider configuration.
- Optional Gemini API key.
- Live listing feature flag.
- Live collection feature flag.
- External UPI initiation feature flag.
- Rate-limiting configuration.
- Administrator provisioning.

Store confirmed recipient payment configuration appropriately.

Never commit private service-account keys or storage administration credentials.

Do not include unverified personal payment contact details in public configuration.

Health endpoints must distinguish:

- Application availability.
- Firebase configuration availability.
- Authentication readiness.
- Actual database readiness.
- Object-storage readiness.
- External UPI configuration.
- Optional AI configuration.
- Live operational status.

Do not treat SDK initialization as proof of successful persistence.

## 42. Repository architecture

Use a maintainable feature-oriented structure.

Suggested layout:

```text
ReLoop/
  src/
    components/
    features/
      auth/
      marketplace/
      camera/
      uploads/
      location/
      collections/
      payments/
      impact/
    pages/
    layouts/
    hooks/
    context/
    i18n/
    lib/
    schemas/
    types/
    styles/
  server/
    auth/
    repositories/
    storage/
    services/
    payments/
    security/
  api/
  public/
    brand/
    icons/
  tests/
    unit/
    integration/
    e2e/
  docs/
    ARCHITECTURE.md
    REQUIREMENTS.md
    DATA_MODEL.md
    STORAGE.md
    PAYMENTS.md
    SECURITY.md
    DESIGN_SYSTEM.md
    DEPLOYMENT.md
    PROGRESS.md
    VERIFICATION_REPORT.md
  .github/
    workflows/
  firestore.rules
  firestore.indexes.json
  storage.rules
  firebase.json
  .env.example
  .gitignore
  package.json
  dependency-lockfile
  README.md
  vercel.json
```

Adapt appropriately to the actual implementation.

Avoid giant monolithic components and duplicated business logic.

Keep authorization, validation and payment-state rules centralized.

Configure Firestore rules and indexes for the actual database being used, including named databases where applicable.

## 43. Build system and CI

Provide reproducible commands for:

- Dependency installation.
- Development.
- Type checking.
- Linting.
- Unit tests.
- Integration tests.
- Browser tests.
- Production build.
- Production preview.

Create a GitHub Actions verification workflow.

Use the exact package manager and compatible version required by the committed lockfile.

For example:

- npm lockfile: use npm ci.
- Bun lockfile: use a compatible Bun version and frozen installation.
- pnpm lockfile: use a compatible pnpm version and frozen installation.

Do not mix package-manager assumptions.

Verify compatibility rather than assuming every Bun release supports every lockfile format.

CI must perform meaningful verification, not merely compile the frontend.

## 44. Automated testing

Implement tests covering:

- Authentication state.
- User-profile ownership.
- Role-based authorization.
- Listing validation.
- Image validation.
- Image ownership.
- Storage access restrictions.
- GPS input validation.
- Address privacy.
- Pickup scheduling.
- Availability reservation.
- Collection state transitions.
- Duplicate prevention.
- Material weight calculations.
- Price calculations.
- UPI ID-format validation.
- Payment destination validation.
- UPI request encoding.
- Payment-state integrity.
- Disabled payment configuration.
- Unauthorized payment reconciliation.
- Notifications.
- Environmental metric calculations.
- Demonstration isolation.
- Public listing redaction.
- API error handling.

Test both permitted and forbidden operations.

Use isolated test environments.

Never initiate actual financial transactions during automated tests.

## 45. Mandatory end-to-end acceptance workflow

Execute the complete fictional Sell Scrap lifecycle.

1. Citizen signs in through an isolated test authentication mechanism.
2. Citizen creates a listing for recyclable material.
3. Citizen selects or captures a test photograph.
4. Photograph uploads to configured test storage.
5. Image reference persists.
6. Citizen selects a pickup location.
7. Citizen chooses a partner.
8. Citizen selects a collection slot.
9. Citizen saves a test UPI ID.
10. Citizen confirms the pickup.
11. Request persists.
12. Collector accepts the request.
13. Collector records collection.
14. Actual measured weight is recorded.
15. Partner proposes the final price.
16. Citizen accepts the price.
17. External payment information is prepared without transferring real money.
18. Payment status remains unverified until appropriately reconciled.
19. Material handover is recorded.
20. Processing outcome is recorded.
21. Environmental dashboard updates correctly.
22. Unauthorized users remain unable to access private records.

Also verify:

- Recycle workflow.
- Donation workflow.
- Repair workflow.
- Exchange workflow.
- Cancellation.
- Rescheduling.
- Disputes.
- Persistent image retrieval.
- Camera permission denial.
- No-camera fallback.
- Mobile rear-camera preference.
- Geolocation permission denial.
- Manual location selection.
- Offline draft recovery.
- Language switching.
- Responsive navigation.
- Direct route loading.

Test real Google Sign-In, camera hardware and live storage separately where the environment permits.

Do not claim these tests were executed if only simulations were available.

## 46. Persistence acceptance tests

Verify that:

1. A test user profile is stored.
2. A listing is created.
3. Its image is uploaded.
4. A pickup request is created.
5. A test payout preference is stored privately.
6. The application is refreshed.
7. The server is restarted or independently reinitialized.
8. The same account retrieves all expected records.
9. An authorized actor updates the collection.
10. The update remains available after another independent session.
11. Unrelated users cannot retrieve private records.
12. Relevant audit history is retained.

If genuine cloud credentials are unavailable, verify against emulators or isolated configured services where possible.

Report live cloud persistence separately from emulator verification.

Do not use temporary browser storage as proof of cross-device persistence.

## 47. Vercel deployment preparation

Verify:

- Correct Vite framework configuration.
- Supported Node.js runtime.
- Package-manager compatibility.
- Correct build command.
- Correct output directory.
- Serverless API routing.
- ESM import compatibility.
- Runtime dependency bundling.
- Nested-route navigation.
- Static image handling.
- Environment validation.
- Firebase initialization.
- Object-storage configuration.
- HTTPS camera support.
- HTTPS geolocation support.
- Firebase Authorized Domains requirements.

Ensure public production visitors do not require a Vercel developer account.

Keep application authentication and administrative permissions intact.

Do not automatically enable billing.

Provide exact deployment instructions for any external services that require configuration.

Do not claim successful deployment unless the application has actually been deployed and verified.

## 48. Mandatory final quality cycle

After implementation:

1. Inspect the actual source code.
2. Audit the complete specification.
3. Identify missing requirements.
4. Complete technically available functionality.
5. Install dependencies reproducibly.
6. Execute TypeScript checks.
7. Execute linting.
8. Execute unit tests.
9. Execute integration tests.
10. Build the production application.
11. Start the production-compatible application.
12. Test public routes.
13. Test authentication where available.
14. Test citizen workflows.
15. Test collector workflows.
16. Test partner workflows.
17. Test administrator workflows.
18. Verify database operations.
19. Verify object-storage operations.
20. Verify camera and GPS behavior.
21. Verify UPI and payment-state integrity.
22. Inspect browser console and network errors.
23. Inspect responsive layouts.
24. Identify defects.
25. Correct defects.
26. Rebuild.
27. Retest.
28. Execute full regression tests.
29. Review Vercel compatibility.
30. Update documentation.

Do not weaken security controls to make tests pass.

Do not remove working functionality to obtain a successful build.

Do not fabricate test results.

## 49. Final implementation report

Provide a detailed report containing:

- Actual architecture.
- Implemented features.
- Routes.
- Database collections.
- Storage provider.
- Authentication implementation.
- Authorization model.
- Camera implementation.
- GPS implementation.
- Payment-method functionality.
- UPI linking.
- External UPI initiation limitations.
- Collection lifecycle.
- Responsive design.
- Motion system.
- Actual dependency versions.
- Actual build results.
- Actual test counts.
- Defects identified.
- Defects corrected.
- Remaining defects.
- External configuration requirements.
- Vercel deployment instructions.

Use separate verdicts:

- PASS.
- PARTIAL.
- FAIL.
- NOT TESTED.
- EXTERNALLY BLOCKED.

Include verdicts for:

1. Functional implementation.
2. Google Sign-In.
3. Persistent Firestore.
4. Cross-device persistence.
5. Desktop webcam capture.
6. Mobile rear-camera capture.
7. Persistent image uploads.
8. Image retrieval.
9. Storage security.
10. GPS and location selection.
11. Marketplace functionality.
12. Collection management.
13. UPI linking.
14. External UPI initiation.
15. Payment-state integrity.
16. Collector portal.
17. Partner portal.
18. Administration.
19. Authorization.
20. Security.
21. Mobile responsiveness.
22. Desktop responsiveness.
23. Interaction smoothness.
24. Performance.
25. Accessibility.
26. Localization.
27. Offline functionality.
28. Automated testing.
29. Production build.
30. Vercel compatibility.
31. Public demonstration readiness.
32. Live commercial operation readiness.

Never classify externally unavailable functionality as verified.

## 50. Final directive

Build ReLoop as a complete, functional and technically mature circular economy platform.

Implement genuine Google Sign-In.

Implement genuine persistent database storage.

Implement genuine webcam and smartphone camera capture.

Implement genuine persistent image uploads.

Implement working GPS-based location selection.

Implement private UPI linking.

Implement honest payment-method selection and appropriately configured external UPI initiation.

Implement the entire marketplace and collection lifecycle.

Create premium mobile and desktop experiences.

Support smooth refresh-rate-independent transitions with a requested maximum animation target of 165 FPS.

Maintain strict privacy and security boundaries.

Make the application independently deployable to Vercel.

Do not reduce it to a superficial prototype.

Do not fabricate partners, payment confirmations, environmental statistics or verification results.

Implement, integrate, build, test, debug, rebuild and retest.

Begin complete development immediately.