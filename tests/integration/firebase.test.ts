import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';

const projectId = 'demo-reloop-p3';
const bucket = `gs://${projectId}.appspot.com`;
const ownerId = 'citizen-one';
const anotherId = 'citizen-two';
const partnerId = 'verified-partner';
const listingId = 'listing-example';
const listingPhoto = `listings/${ownerId}/${listingId}/photo.webp`;
const requestId = 'req_fixture-key';
const privatePhoto = `collections/${ownerId}/${requestId}/photo.webp`;
const date = '2027-01-10';
const slot = '09:00 AM - 11:00 AM';
const timestamp = () => firebase.firestore.FieldValue.serverTimestamp();
let environment: RulesTestEnvironment;

function account(id: string) {
  return environment.authenticatedContext(id, { email_verified: true });
}

before(async () => {
  if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_STORAGE_EMULATOR_HOST) {
    throw new Error('Start the isolated Firestore and Storage emulators before running this suite.');
  }
  environment = await initializeTestEnvironment({
    projectId,
    firestore: { rules: await readFile('firestore.rules', 'utf8') },
    storage: { rules: await readFile('storage.rules', 'utf8') },
  });
  await environment.clearFirestore();
  await environment.clearStorage();
  await environment.withSecurityRulesDisabled(async (admin) => {
    const db = admin.firestore();
    await db.doc(`partners/${partnerId}`).set({
      id: partnerId, ownerUid: 'partner-worker', name: 'Test Recycler', organizationType: 'recycler',
      categories: ['recycle'], serviceZones: ['Napier Town'], verified: true, available: true,
      active: true, isDemoData: false, createdAt: timestamp(), updatedAt: timestamp(),
    });
    await db.doc('admins/admin-one').set({ uid: 'admin-one', createdAt: timestamp() });
    await db.doc('staff/partner-worker').set({ uid: 'partner-worker', role: 'partner', active: true, partnerId, updatedAt: timestamp() });
    await db.doc('staff/collector-worker').set({ uid: 'collector-worker', role: 'collector', active: true, partnerId, updatedAt: timestamp() });
    await db.doc('staff/other-worker').set({ uid: 'other-worker', role: 'partner', active: true, partnerId: 'other-organization', updatedAt: timestamp() });
    await db.doc('settings/operational').set({ id: 'operational', liveListingsEnabled: false, liveCollectionsEnabled: true, externalUpiEnabled: false, updatedAt: timestamp() });
  });
});

after(async () => { await environment?.cleanup(); });

test('private profile, payout and address persist across sessions with owner access', async () => {
  const db = account(ownerId).firestore();
  await assertSucceeds(db.doc(`users/${ownerId}`).set({
    uid: ownerId, displayName: 'Fixture Citizen', role: 'citizen', preferredLanguage: 'en',
    createdAt: timestamp(), updatedAt: timestamp(),
  }));
  const payout = `users/${ownerId}/private/profile`;
  await assertSucceeds(db.doc(payout).set({
    uid: ownerId, upiId: 'fixture@bank', maskedUpiId: 'f***@bank',
    preferredPayoutMethod: 'upi', updatedAt: timestamp(),
  }));
  const address = `users/${ownerId}/savedAddresses/fixture-address`;
  await assertSucceeds(db.doc(address).set({
    id: 'fixture-address', userId: ownerId, label: 'Home', city: 'Jabalpur',
    locality: 'Napier Town', street: 'Fixture Lane', isDefault: true,
    createdAt: timestamp(), updatedAt: timestamp(),
  }));
  const independent = account(ownerId).firestore();
  assert.equal((await assertSucceeds(independent.doc(payout).get())).get('upiId'), 'fixture@bank');
  assert.equal((await assertSucceeds(independent.doc(address).get())).get('street'), 'Fixture Lane');
  await assertFails(account(anotherId).firestore().doc(payout).get());
  await assertFails(account(anotherId).firestore().doc(address).get());
  await assertSucceeds(independent.doc(address).delete());
});

test('photos remain private until authorized listing publication, and saved items persist', async () => {
  const owner = account(ownerId);
  const db = owner.firestore();
  const publicContext = environment.unauthenticatedContext();
  const item = db.doc(`listings/${listingId}`);
  const photo = owner.storage(bucket).ref(listingPhoto);
  const publicPhoto = publicContext.storage(bucket).ref(listingPhoto);
  const webp = await readFile('tests/fixtures/photos/demo-lamp.webp');
  await assertSucceeds(Promise.resolve(photo.put(Uint8Array.from(webp), { contentType: 'image/webp' })));
  await assertFails(publicPhoto.getMetadata());
  const listing = {
    id: listingId, ownerUid: ownerId, title: 'Lamp for reuse', description: 'Fixture describing a reusable lamp.',
    serviceCategory: 'exchange', materialCategory: 'Brass', condition: 'good', quantity: 1,
    indicativePricePaise: 0, imageUrls: [listingPhoto], generalLocality: 'Napier Town',
    availability: 'available', status: 'active', isDemoData: false,
    createdAt: timestamp(), updatedAt: timestamp(),
  };
  await assertFails(item.set(listing));
  await environment.withSecurityRulesDisabled(async (admin) => {
    await admin.firestore().doc('settings/operational').update({ liveListingsEnabled: true });
  });
  await assertSucceeds(item.set(listing));
  const visible = await assertSucceeds(publicContext.firestore().collection('listings')
    .where('status', '==', 'active').where('isDemoData', '==', false).get());
  assert.equal(visible.docs[0]?.id, listingId);
  assert.equal((await assertSucceeds(publicPhoto.getMetadata())).size, webp.length);
  const bookmark = `users/${ownerId}/savedListings/${listingId}`;
  await assertSucceeds(db.doc(bookmark).set({ listingId, createdAt: timestamp() }));
  assert.equal((await assertSucceeds(account(ownerId).firestore().doc(bookmark).get())).get('listingId'), listingId);
  await assertFails(account(anotherId).firestore().doc(bookmark).get());
  await assertSucceeds(item.delete());
  await assertFails(publicPhoto.getMetadata());
  await assertSucceeds(photo.delete());
});

test('pickup records and their private fields respect assignment and exclusive slots', async () => {
  function book(db: firebase.firestore.Firestore, uid: string, id: string, key: string, photoUrls: string[]) {
    const batch = db.batch();
    batch.set(db.doc(`partners/${partnerId}/slots/${date}_${slot}`), { requestId: id });
    const pickup = db.doc(`pickupRequests/${id}`);
    batch.set(pickup, {
      id, referenceCode: 'RLP-JBP-123456', citizenUid: uid, partnerId,
      serviceCategory: 'recycle', materialCategory: 'Paper', itemTitle: 'Paper bundle',
      indicativePricePaise: 0, paymentDirection: 'none', paymentMethod: 'none',
      paymentStatus: 'not_applicable', status: 'requested', outcome: 'pending',
      slotDate: date, slotWindow: slot, generalLocality: 'Napier Town',
      photoUrls, idempotencyKey: key, revision: 1, isDemoData: false, exclusiveSlot: true,
      createdAt: timestamp(), updatedAt: timestamp(),
    });
    batch.set(pickup.collection('privateLocation').doc('details'), {
      requestId: id, citizenUid: uid, city: 'Jabalpur', locality: 'Napier Town',
      street: 'Fixture Lane', sourceMode: 'manual', updatedAt: timestamp(),
    });
    batch.set(pickup.collection('events').doc('event-initial'), {
      id: 'event-initial', requestId: id, citizenUid: uid, actorUid: uid, actorRole: 'citizen',
      toStatus: 'requested', createdAt: timestamp(),
    });
    return batch.commit();
  }
  const owner = account(ownerId);
  const partner = account('partner-worker');
  const collector = account('collector-worker');
  const unrelated = account('other-worker');
  const evidence = owner.storage(bucket).ref(privatePhoto);
  await assertSucceeds(Promise.resolve(evidence.put(Uint8Array.from(await readFile('tests/fixtures/photos/demo-lamp.webp')), { contentType: 'image/webp' })));
  await assertSucceeds(book(owner.firestore(), ownerId, requestId, 'fixture-key', [privatePhoto]));
  await assertFails(book(account(anotherId).firestore(), anotherId, 'req_other-key', 'other-key', []));
  const base = `pickupRequests/${requestId}`;
  assert.equal((await assertSucceeds(account(ownerId).firestore().doc(base).get())).get('status'), 'requested');
  await assertSucceeds(partner.firestore().doc(base).get());
  await assertFails(unrelated.firestore().doc(base).get());
  await assertFails(partner.firestore().doc(`${base}/privateLocation/details`).get());
  await assertFails(unrelated.storage(bucket).ref(privatePhoto).getMetadata());
  await assertSucceeds(partner.storage(bucket).ref(privatePhoto).getMetadata());

  // Partner accepts and assigns collector within the organization; assigned collector gains privateLocation read
  const acceptBatch = partner.firestore().batch();
  acceptBatch.update(partner.firestore().doc(base), {
    status: 'collector_assigned', collectorUid: 'collector-worker', lastEventId: 'event-assign', revision: 2, updatedAt: timestamp(),
  });
  acceptBatch.set(partner.firestore().doc(`${base}/events/event-assign`), {
    id: 'event-assign', requestId, citizenUid: ownerId, actorUid: 'partner-worker', actorRole: 'partner',
    fromStatus: 'requested', toStatus: 'collector_assigned', createdAt: timestamp(),
  });
  await assertSucceeds(acceptBatch.commit());
  await assertSucceeds(collector.firestore().doc(`${base}/privateLocation/details`).get());

  const db = owner.firestore();
  const rescheduledDate = '2027-01-11';
  const reschedule = db.batch();
  reschedule.set(db.doc(`partners/${partnerId}/slots/${rescheduledDate}_${slot}`), { requestId });
  reschedule.delete(db.doc(`partners/${partnerId}/slots/${date}_${slot}`));
  reschedule.update(db.doc(base), { slotDate: rescheduledDate, revision: 3, updatedAt: timestamp() });
  reschedule.set(db.doc(`${base}/events/event-reschedule`), {
    id: 'event-reschedule', requestId, citizenUid: ownerId, actorUid: ownerId, actorRole: 'citizen',
    fromStatus: 'collector_assigned', toStatus: 'collector_assigned', createdAt: timestamp(),
  });
  await assertSucceeds(reschedule.commit());
  assert.equal((await assertSucceeds(account(ownerId).firestore().doc(base).get())).get('slotDate'), rescheduledDate);
  await assertSucceeds(book(account(anotherId).firestore(), anotherId, 'req_other-key', 'other-key', []));
  const cancellation = db.batch();
  cancellation.update(db.doc(base), { status: 'cancelled', lastEventId: 'event-cancel', revision: 4, updatedAt: timestamp() });
  cancellation.set(db.doc(`${base}/events/event-cancel`), {
    id: 'event-cancel', requestId, citizenUid: ownerId, actorUid: ownerId, actorRole: 'citizen',
    fromStatus: 'collector_assigned', toStatus: 'cancelled', createdAt: timestamp(),
  });
  cancellation.delete(db.doc(`partners/${partnerId}/slots/${rescheduledDate}_${slot}`));
  await assertSucceeds(cancellation.commit());
  assert.equal((await assertSucceeds(db.doc(base).get())).get('status'), 'cancelled');
  await assertSucceeds(evidence.delete());
});

test('payment record and request state commit together and remain visible to participants', async () => {
  const id = 'req_payment-key';
  const orderPath = `pickupRequests/${id}`;
  const paymentPath = `externalPaymentRecords/${id}`;
  await environment.withSecurityRulesDisabled(async (admin) => {
    await admin.firestore().doc(orderPath).set({
      id, referenceCode: 'RLP-JBP-123456', citizenUid: ownerId, partnerId,
      serviceCategory: 'repair', materialCategory: 'Lamp', itemTitle: 'Fixture lamp',
      indicativePricePaise: 10000, proposedPricePaise: 12000, finalPricePaise: 12000,
      paymentDirection: 'citizen_pays', paymentMethod: 'cash_on_pickup',
      paymentStatus: 'method_selected', status: 'final_price_accepted', outcome: 'pending',
      slotDate: date, slotWindow: slot, generalLocality: 'Napier Town', photoUrls: [],
      idempotencyKey: 'payment-key', revision: 1, isDemoData: false, createdAt: timestamp(), updatedAt: timestamp(),
    });
  });
  const db = account(ownerId).firestore();
  const order = db.doc(orderPath);
  const payment = db.doc(paymentPath);
  await assertFails(order.update({ paymentStatus: 'reported_by_participant', revision: 2, updatedAt: timestamp() }));
  const reported = db.batch();
  reported.update(order, { paymentStatus: 'reported_by_participant', revision: 2, updatedAt: timestamp() });
  reported.set(payment, {
    id, requestId: id, citizenUid: ownerId, partnerId, direction: 'citizen_pays',
    method: 'cash_on_pickup', amountPaise: 12000, status: 'reported_by_participant',
    createdAt: timestamp(), updatedAt: timestamp(),
  });
  await assertSucceeds(reported.commit());
  const partner = account('partner-worker').firestore();
  const reconciled = partner.batch();
  reconciled.update(partner.doc(orderPath), { paymentStatus: 'manually_reconciled', revision: 3, updatedAt: timestamp() });
  reconciled.update(partner.doc(paymentPath), { status: 'manually_reconciled', reconciledByUid: 'partner-worker', updatedAt: timestamp() });
  await assertSucceeds(reconciled.commit());
  const persisted = await assertSucceeds(account(ownerId).firestore().doc(paymentPath).get());
  assert.equal(persisted.get('status'), 'manually_reconciled');
  assert.equal(persisted.get('amountPaise'), 12000);
  await assertFails(account('other-worker').firestore().doc(paymentPath).get());
});

test('partner onboarding, private contact isolation, and admin verification respect least privilege', async () => {
  const applicant = account(anotherId).firestore();
  const admin = account('admin-one').firestore();
  const candidateId = 'partner_candidate_1';

  // Applicant cannot self-verify or forge confirmed merchant UPI
  await assertFails(applicant.doc(`partners/${candidateId}`).set({
    id: candidateId, ownerUid: anotherId, name: 'Rogue Recycler', organizationType: 'recycler',
    categories: ['recycle'], serviceZones: ['Napier Town'], verified: true, available: true,
    active: true, isDemoData: false, confirmedUpiVpa: 'rogue@okaxis', createdAt: timestamp(), updatedAt: timestamp(),
  }));

  // Valid onboarding submission creates unverified partner + private contact subdoc
  const applyBatch = applicant.batch();
  applyBatch.set(applicant.doc(`partners/${candidateId}`), {
    id: candidateId, ownerUid: anotherId, name: 'Narmada Scrap Co', organizationType: 'scrap_dealer',
    categories: ['sell-scrap'], serviceZones: ['Napier Town'], verified: false, available: true,
    active: true, isDemoData: false, createdAt: timestamp(), updatedAt: timestamp(),
  });
  applyBatch.set(applicant.doc(`partners/${candidateId}/private/contact`), {
    partnerId: candidateId, ownerUid: anotherId, contactEmail: 'owner@narmada.org',
    contactPhone: '+919826012345', proposedUpiVpa: 'narmada@okicici', updatedAt: timestamp(),
  });
  await assertSucceeds(applyBatch.commit());

  // Unrelated citizens cannot read unverified partner or private onboarding contacts
  await assertFails(account(ownerId).firestore().doc(`partners/${candidateId}`).get());
  await assertFails(account(ownerId).firestore().doc(`partners/${candidateId}/private/contact`).get());

  // Admin can inspect private contact, verify partner, confirm UPI, and provision staff
  await assertSucceeds(admin.doc(`partners/${candidateId}/private/contact`).get());
  await assertSucceeds(admin.doc(`partners/${candidateId}`).update({
    verified: true, confirmedUpiVpa: 'narmada.verified@okicici', confirmedUpiName: 'Narmada Scrap Co', updatedAt: timestamp(),
  }));
  await assertSucceeds(admin.doc(`staff/${anotherId}`).set({
    uid: anotherId, role: 'partner', partnerId: candidateId, active: true, updatedAt: timestamp(),
  }));
});

test('per-order payoutAuthorization isolates citizen UPI until explicit consent and shares only with paying partner', async () => {
  const payoutOrderId = 'req_payout-consent';
  await environment.withSecurityRulesDisabled(async (admin) => {
    await admin.firestore().doc(`pickupRequests/${payoutOrderId}`).set({
      id: payoutOrderId, referenceCode: 'RLP-JBP-777111', citizenUid: ownerId, partnerId,
      serviceCategory: 'sell-scrap', materialCategory: 'Copper', itemTitle: 'Copper wire bundle',
      indicativePricePaise: 30000, proposedPricePaise: 35000, finalPricePaise: 35000,
      paymentDirection: 'partner_pays', paymentMethod: 'upi',
      paymentStatus: 'method_selected', status: 'final_price_accepted', outcome: 'pending',
      slotDate: date, slotWindow: slot, generalLocality: 'Napier Town', photoUrls: [],
      idempotencyKey: 'payout-consent', revision: 1, isDemoData: false, createdAt: timestamp(), updatedAt: timestamp(),
    });
  });

  const citizenDb = account(ownerId).firestore();
  const partnerDb = account('partner-worker').firestore();
  const otherPartnerDb = account('other-worker').firestore();
  const consentDoc = `pickupRequests/${payoutOrderId}/payoutAuthorization/details`;

  // Mismatched amount fails rule check
  await assertFails(citizenDb.doc(consentDoc).set({
    requestId: payoutOrderId, citizenUid: ownerId, partnerId,
    recipientVpa: 'citizen@oksbi', recipientName: 'Citizen One',
    amountPaise: 1000, consentGranted: true, grantedAt: timestamp(), updatedAt: timestamp(),
  }));

  // Valid explicit consent succeeds
  await assertSucceeds(citizenDb.doc(consentDoc).set({
    requestId: payoutOrderId, citizenUid: ownerId, partnerId,
    recipientVpa: 'citizen@oksbi', recipientName: 'Citizen One',
    amountPaise: 35000, consentGranted: true, grantedAt: timestamp(), updatedAt: timestamp(),
  }));

  // Assigned paying partner can read consented payout VPA; unrelated partner cannot
  assert.equal((await assertSucceeds(partnerDb.doc(consentDoc).get())).get('recipientVpa'), 'citizen@oksbi');
  await assertFails(otherPartnerDb.doc(consentDoc).get());
  await assertFails(account(anotherId).firestore().doc(consentDoc).get());

  // Citizen can revoke consent
  await assertSucceeds(citizenDb.doc(consentDoc).delete());
});

