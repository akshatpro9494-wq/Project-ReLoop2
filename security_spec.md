# ReLoop Security Specification (Phase 0 — Payload-First TDD)

## 1. Core Data Invariants
1. No user can create or update `/users/{userId}` with `role != "citizen"` unless an admin performs the role assignment.
2. PII (`email`, `phone`, `upiId`, exact street address, `lat`/`lng`) MUST NEVER exist in `/users/{userId}` or `/listings/{listingId}` or public `/partners/{partnerId}`. Partner onboarding contact details live strictly in `/partners/{partnerId}/private/contact`.
3. `/users/{userId}/private/{docId}` and `/users/{userId}/savedAddresses/{addressId}` are strictly restricted to `isOwner(userId)` (or `isAdmin()` for savedAddresses).
4. `/pickupRequests/{requestId}/privateLocation/{docId}` is readable ONLY by `citizenUid`, the assigned `collectorUid` on the parent `/pickupRequests/{requestId}`, or `isAdmin()`.
5. `/pickupRequests/{requestId}/payoutAuthorization/{docId}` is written ONLY by the owning `citizenUid` when `finalPricePaise > 0` and `paymentDirection == "partner_pays"`, and readable ONLY by `citizenUid`, active assigned `partner` staff (`assignedOrganization(partnerId)`), or `isAdmin()`.
6. `/pickupRequests/{requestId}/events/{eventId}` and `/auditLogs/{logId}` are append-only (immutable after creation).
7. Terminal pickup statuses (`completed`, `cancelled`, `rejected`) reject non-admin updates.
8. Payment status cannot jump to `manually_reconciled` by a regular citizen; only `isAdmin()` or authorized assigned partner reconciliation flow can record `manually_reconciled`.
9. Partner onboarding applications MUST create with `verified == false`, `isDemoData == false`, `ownerUid == request.auth.uid`, and cannot inject `confirmedUpiVpa`/`confirmedUpiName`; only `isAdmin()` can verify partners or set confirmed merchant UPI details.
10. Document IDs must satisfy `^[a-zA-Z0-9_\\-]+$` and length `<= 128`.
11. Every `create` and `update` uses server timestamps (`request.time`) and strict `hasOnly()` key checks to block shadow/ghost fields.
12. Public `list` queries on private collections (`pickupRequests`, `notifications`, `disputes`, `externalPaymentRecords`) require `resource.data` ownership/assignment filters.

## 2. Adversarial Payloads (Dirty Dozen + P4 Extensions)
1. **Privilege Escalation on Signup**: Citizen creates `/users/u1` with `role: "admin"` -> `PERMISSION_DENIED`.
2. **Self-Role Update**: Citizen updates `/users/u1` changing `role` to `"collector"` -> `PERMISSION_DENIED`.
3. **Ghost / Shadow Field Injection**: Citizen creates `/listings/l1` with extra `isVerified: true` or `adminOverride: true` -> `PERMISSION_DENIED`.
4. **PII Leak into Public Listing**: Citizen creates `/listings/l1` with `upiId` or `phone` field -> `PERMISSION_DENIED`.
5. **Cross-User Private Payout Read**: User B attempts `get` on `/users/userA/private/payout` -> `PERMISSION_DENIED`.
6. **Cross-User Saved Address Write**: User B attempts `create` on `/users/userA/savedAddresses/addr1` -> `PERMISSION_DENIED`.
7. **Unverified Email Spoofing**: Unverified user (`email_verified: false`) attempts write -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Attacker writes document with ID containing `../` or 500-char string -> `PERMISSION_DENIED`.
9. **Unauthorized Private Location Read**: Unrelated Collector C attempts `get` on `/pickupRequests/req1/privateLocation/details` where `collectorUid != C` -> `PERMISSION_DENIED`.
10. **Terminal State Tampering**: Citizen attempts to update `/pickupRequests/req1` after `status == "completed"` -> `PERMISSION_DENIED`.
11. **Fake Payment Reconciliation**: Citizen attempts to set `paymentStatus: "manually_reconciled"` on `/pickupRequests/req1` -> `PERMISSION_DENIED`.
12. **Audit Log Tampering**: Non-admin or admin attempts `update` or `delete` on `/auditLogs/log1` -> `PERMISSION_DENIED`.
13. **Self-Verified Partner / Merchant UPI Hijack**: Applicant creates or updates `/partners/p1` with `verified: true` or `confirmedUpiVpa: "attacker@upi"` -> `PERMISSION_DENIED`.
14. **Unauthorized Order Payout VPA Read**: Unrelated partner or collector attempts `get` on `/pickupRequests/req1/payoutAuthorization/details` -> `PERMISSION_DENIED`.
15. **Non-Admin Operational Flag Mutation**: Non-admin updates `/settings/operational` -> `PERMISSION_DENIED`.
