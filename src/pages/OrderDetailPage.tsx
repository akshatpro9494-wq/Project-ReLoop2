import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, AlertCircle, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useReLoop } from '../context/ReLoopContext';
import { UpiQrCard } from '../features/payments/UpiQrCard';
import { formatUserError } from '../lib/firebaseErrors';
import { LIFECYCLE_MILESTONES, formatInrFromPaise, PICKUP_TIME_SLOTS, pickupDateInJabalpur } from '../lib/lifecycle';
import { resolveRecipientUpiForOrder } from '../lib/payments';

export const OrderDetailPage: React.FC = () => {
  const language = useReLoop().lang;
  const local = (english: string, hindi: string) => (language === 'hi' ? hindi : english);
  const { id } = useParams<{ id: string }>();
  const {
    pickupRequests,
    eventsByRequest,
    partners,
    operationalConfig,
    privateProfile,
    payoutAuthorizationsByRequest,
    loadPayoutAuthorization,
    grantPayoutConsent,
    revokePayoutConsent,
    transitionPickupStatus,
    updatePickupPayment,
    reschedulePickup,
    createDispute,
    effectiveRole,
    firebaseUser,
    staffPartnerId,
    demoMode,
    authLoading,
  } = useReLoop();

  const order = pickupRequests.find((r) => r.id === id);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleWindow, setRescheduleWindow] = useState<string>(PICKUP_TIME_SLOTS[0]);
  const [rescheduling, setRescheduling] = useState(false);
  const [txRefInput, setTxRefInput] = useState('');
  const [disputeReason, setDisputeReason] = useState<'weight_mismatch' | 'price_disagreement' | 'payment_unverified' | 'missed_pickup' | 'other'>('weight_mismatch');
  const [disputeText, setDisputeText] = useState('');
  const [showDispute, setShowDispute] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);

  const [photoSources, setPhotoSources] = useState<string[]>([]);
  const [photoError, setPhotoError] = useState(false);
  const photos = order?.photoUrls;
  const canReadPhotos = Boolean(
    order &&
      ((__RELOOP_FIXTURES__ && order.isDemoData) ||
        (firebaseUser &&
          (order.citizenUid === firebaseUser.uid ||
            order.collectorUid === firebaseUser.uid ||
            effectiveRole === 'admin' ||
            (effectiveRole === 'partner' && order.partnerId === staffPartnerId))))
  );
  const isDemoPhoto = Boolean(order?.isDemoData);

  useEffect(() => {
    if (!order || order.paymentDirection !== 'partner_pays' || order.paymentMethod !== 'upi') return;
    if (order.id in payoutAuthorizationsByRequest) return;
    void loadPayoutAuthorization(order.id);
  }, [order, payoutAuthorizationsByRequest, loadPayoutAuthorization]);

  useEffect(() => {
    setPhotoSources([]);
    setPhotoError(false);
    if (!canReadPhotos || !photos?.length) return;
    if (isDemoPhoto) {
      setPhotoSources(photos.filter((source) => source.startsWith('blob:') || source.startsWith('/photos/')));
      return;
    }
    let active = true;
    const created: string[] = [];
    void import('../lib/storage')
      .then(async ({ readStoragePhoto }) => {
        const results = await Promise.allSettled(photos.map(readStoragePhoto));
        if (!active) return;
        for (const result of results) {
          if (result.status === 'fulfilled') created.push(URL.createObjectURL(result.value));
        }
        setPhotoSources(created);
        setPhotoError(created.length !== photos.length);
      })
      .catch(() => {
        if (active) setPhotoError(true);
      });
    return () => {
      active = false;
      created.forEach((source) => URL.revokeObjectURL(source));
    };
  }, [canReadPhotos, isDemoPhoto, photos]);

  if (authLoading && !order) return <p role="status" className="page-container py-10">Loading your collection…</p>;

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-[#163D2B]">
          {local('Collection record not found', 'पिकअप का रिकॉर्ड नहीं मिला')}
        </h1>
        <Link
          to="/orders"
          className="inline-flex px-5 py-2.5 rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium"
        >
          {local('Back to Orders', 'पिकअप अनुरोधों पर लौटें')}
        </Link>
      </div>
    );
  }

  const partner = partners.find((p) => p.id === order.partnerId);
  const events = eventsByRequest[order.id] || [];
  const payoutAuth = payoutAuthorizationsByRequest[order.id] ?? null;

  const resolvedUpi = resolveRecipientUpiForOrder({
    order,
    partner,
    operationalConfig,
    payoutAuthorization: payoutAuth,
  });

  const handleCitizenAction = async (fn: () => Promise<void>, successText: string) => {
    setActionErr(null);
    setActionMsg(null);
    try {
      await fn();
      setActionMsg(successText);
    } catch (err) {
      setActionErr(formatUserError(err, 'Action failed.'));
    }
  };

  const isOwnerCitizen =
    (firebaseUser && order.citizenUid === firebaseUser.uid) ||
    (demoMode && effectiveRole === 'citizen');

  const isAssignedPartnerOrAdmin =
    effectiveRole === 'admin' ||
    (effectiveRole === 'partner' && (demoMode || order.partnerId === staffPartnerId));

  const canCitizenCancel =
    effectiveRole === 'citizen' &&
    ['draft', 'requested', 'awaiting_partner_acceptance', 'accepted', 'scheduled', 'collector_assigned', 'collection_attempted'].includes(
      order.status
    );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <Link
        to="/orders"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#55615A] hover:text-[#163D2B]"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>{local('Back to Orders', 'पिकअप अनुरोधों पर लौटें')}</span>
      </Link>

      <div className="rounded-2xl bg-white border border-[#242D28]/12 p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#242D28]/10 pb-5">
          <div className="space-y-1">
            <p className="text-xs font-mono text-[#55615A] tabular-nums">
              <span>{order.referenceCode}</span>
              <span aria-hidden="true"> · </span>
              <span className="font-sans">{order.serviceCategory}</span>
              <span aria-hidden="true"> · </span>
              <span className="font-sans">{order.generalLocality}</span>
              {__RELOOP_FIXTURES__ && order.isDemoData && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="font-sans text-[#92785C]">Synthetic Demo Record</span>
                </>
              )}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#163D2B]">
              {order.itemTitle}
            </h1>
            <p className="text-sm text-[#55615A]">
              Partner: {partner?.name || order.partnerId} · Scheduled: {order.slotDate} ({order.slotWindow})
              {order.collectorUid ? ` · Collector: ${order.collectorUid}` : ''}
            </p>
          </div>

          <div className="text-right space-y-1">
            <p className="text-xs text-[#55615A]">{local('Current Verified Status', 'वर्तमान सत्यापित स्थिति')}</p>
            <p className="text-base font-semibold text-[#287A50]">
              {order.status.replace(/_/g, ' ')}
            </p>
            <p className="text-xs text-[#55615A]">Outcome: {order.outcome}</p>
          </div>
        </div>

        {(photoSources.length > 0 || photoError) && (
          <section className="space-y-3">
            <h2 className="font-display text-xl text-forest">{local('Collection photos', 'पिकअप की तस्वीरें')}</h2>
            {photoError && <p role="status" className="text-sm text-charcoal-muted">Some photos could not be loaded.</p>}
            <ul className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {photoSources.map((source, index) => (
                <li key={source}>
                  <SafeImage src={source} alt={`Collection photo ${index + 1}`} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {order.exclusiveSlot &&
          firebaseUser?.uid === order.citizenUid &&
          ['requested', 'awaiting_partner_acceptance', 'accepted', 'scheduled', 'collection_attempted'].includes(
            order.status
          ) && (
            <details className="checkout-summary">
              <summary>{local('Reschedule pickup', 'पिकअप का समय बदलें')}</summary>
              <form
                className="flex flex-wrap gap-3 items-end"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (rescheduling) return;
                  setRescheduling(true);
                  void handleCitizenAction(
                    () => reschedulePickup(order.id, rescheduleDate, rescheduleWindow),
                    'Pickup rescheduled.'
                  ).finally(() => setRescheduling(false));
                }}
              >
                <label className="grid gap-1">
                  New date
                  <input
                    type="date"
                    min={pickupDateInJabalpur()}
                    required
                    value={rescheduleDate}
                    onChange={(event) => setRescheduleDate(event.target.value)}
                  />
                </label>
                <label className="grid gap-1">
                  Time
                  <select value={rescheduleWindow} onChange={(event) => setRescheduleWindow(event.target.value)}>
                    {PICKUP_TIME_SLOTS.map((slot) => (
                      <option key={slot}>{slot}</option>
                    ))}
                  </select>
                </label>
                <button type="submit" className="action-primary" disabled={rescheduling}>
                  {local('Update pickup time', 'पिकअप का नया समय सहेजें')}
                </button>
              </form>
            </details>
          )}

        {/* Visual Milestone Stepper */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {LIFECYCLE_MILESTONES.map((m, idx) => {
            const reached =
              order.status === m.status ||
              events.some((ev) => ev.toStatus === m.status) ||
              (order.status === 'completed' && idx <= LIFECYCLE_MILESTONES.length - 1);
            return (
              <div
                key={m.status}
                className={`p-3 rounded-xl border text-xs ${
                  reached
                    ? 'bg-[#CDE89A]/30 border-[#287A50]/40 text-[#163D2B]'
                    : 'bg-[#F7F6EF] border-[#242D28]/10 text-[#55615A]'
                }`}
              >
                <div className="flex items-center gap-1.5 font-medium">
                  {reached ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#287A50] shrink-0" aria-hidden="true" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-[#55615A] shrink-0" aria-hidden="true" />
                  )}
                  <span>{m.labelEn}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Weight, Pricing & Honest Payment State */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-[#F7F6EF] border border-[#242D28]/10 space-y-1">
            <p className="text-xs text-[#55615A]">Measured vs Estimated Quantity</p>
            <p className="font-mono text-lg font-semibold text-[#163D2B] tabular-nums">
              {typeof order.actualWeightKg === 'number'
                ? `${order.actualWeightKg} kg verified`
                : `${order.estimatedWeightKg ?? '—'} kg estimated`}
            </p>
            {typeof order.unitCount === 'number' && (
              <p className="text-xs font-mono text-[#55615A] tabular-nums">
                Units: {order.unitCount}
              </p>
            )}
          </div>

          <div className="p-4 rounded-xl bg-[#F7F6EF] border border-[#242D28]/10 space-y-1">
            <p className="text-xs text-[#55615A]">Price Breakdown</p>
            <p className="font-mono text-lg font-semibold text-[#163D2B] tabular-nums">
              {typeof order.finalPricePaise === 'number'
                ? `${formatInrFromPaise(order.finalPricePaise)} agreed`
                : typeof order.proposedPricePaise === 'number'
                ? `${formatInrFromPaise(order.proposedPricePaise)} proposed`
                : `${formatInrFromPaise(order.indicativePricePaise)} indicative`}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#F7F6EF] border border-[#242D28]/10 space-y-1">
            <p className="text-xs text-[#55615A]">
              External Payment Status ({order.paymentMethod.replace(/_/g, ' ')})
            </p>
            <p className="text-base font-semibold text-[#163D2B]">
              {order.paymentStatus.replace(/_/g, ' ')}
            </p>
            {order.externalPaymentRef && (
              <p className="text-xs font-mono text-[#55615A]">Ref: {order.externalPaymentRef}</p>
            )}
          </div>
        </div>

        {/* Citizen Actions & Payment Reporting */}
        {actionMsg && (
          <p role="status" className="p-3 rounded-lg bg-[#CDE89A]/40 text-xs text-[#163D2B] font-medium">
            {actionMsg}
          </p>
        )}
        {actionErr && (
          <p role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
            {actionErr}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          {order.status === 'final_price_proposed' && typeof order.proposedPricePaise === 'number' && (
            <button
              type="button"
              onClick={() =>
                void handleCitizenAction(
                  () =>
                    transitionPickupStatus({
                      requestId: order.id,
                      toStatus: 'final_price_accepted',
                      finalPricePaise: order.proposedPricePaise,
                      note: `Citizen accepted final price ${formatInrFromPaise(order.proposedPricePaise!)}.`,
                    }),
                  'Final price accepted.'
                )
              }
              className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#287A50] text-white text-sm font-medium"
            >
              Accept Proposed Price ({formatInrFromPaise(order.proposedPricePaise)})
            </button>
          )}

          {canCitizenCancel && (
            <button
              type="button"
              onClick={() =>
                void handleCitizenAction(
                  () =>
                    transitionPickupStatus({
                      requestId: order.id,
                      toStatus: 'cancelled',
                      note: 'Cancelled by citizen prior to collector dispatch.',
                    }),
                  'Collection request cancelled.'
                )
              }
              className="px-4 py-2.5 min-h-[44px] rounded-xl border border-red-300 text-red-700 text-sm font-medium hover:bg-red-50"
            >
              Cancel Request
            </button>
          )}

          {order.status !== 'completed' && order.status !== 'cancelled' && (
            <button
              type="button"
              onClick={() => setShowDispute((v) => !v)}
              className="px-4 py-2.5 min-h-[44px] rounded-xl border border-[#242D28]/20 text-sm font-medium text-[#163D2B]"
            >
              {local('Report Problem / Dispute', 'समस्या या विवाद दर्ज करें')}
            </button>
          )}
        </div>

        {/* Direction A: Partner Pays Citizen (Explicit Citizen Consent + Partner Payout Initiation) */}
        {order.paymentDirection === 'partner_pays' &&
          order.paymentMethod === 'upi' &&
          !['cancelled', 'rejected'].includes(order.status) && (
            <div className="space-y-3">
              {isOwnerCitizen && (order.finalPricePaise ?? 0) > 0 && (
                <div className="p-4 rounded-xl bg-[#EFECE1] border border-[#242D28]/12 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-[#287A50] shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="space-y-1 text-xs">
                      <p className="font-semibold text-[#163D2B]">
                        Citizen Payout UPI Consent ({formatInrFromPaise(order.finalPricePaise ?? 0)})
                      </p>
                      <p className="text-[#55615A]">
                        Your private UPI ID is never exposed to partners unless you explicitly authorize payout sharing for this order.
                      </p>
                    </div>
                  </div>

                  {payoutAuth?.consentGranted ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-lg border border-[#242D28]/10 text-xs">
                      <div>
                        <p className="font-medium text-[#163D2B]">
                          Payout UPI authorized: <span className="font-mono">{payoutAuth.recipientVpa}</span> ({payoutAuth.recipientName})
                        </p>
                        <p className="text-[#55615A]">
                          Authorized on {new Date(payoutAuth.grantedAt).toLocaleString()}
                        </p>
                      </div>
                      {order.paymentStatus !== 'manually_reconciled' && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleCitizenAction(
                              () => revokePayoutConsent(order.id),
                              'Payout UPI authorization revoked for this order.'
                            )
                          }
                          className="px-3 py-1.5 rounded-lg border border-red-300 text-red-700 font-medium hover:bg-red-50"
                        >
                          Revoke Payout Consent
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-[#55615A]">
                        {privateProfile?.upiId
                          ? `Saved private UPI: ${privateProfile.maskedUpiId || privateProfile.upiId}`
                          : 'No private UPI ID saved yet.'}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {privateProfile?.upiId ? (
                          <button
                            type="button"
                            onClick={() =>
                              void handleCitizenAction(
                                async () => {
                                  await grantPayoutConsent(order.id);
                                },
                                'Payout UPI consent granted for this collection.'
                              )
                            }
                            className="px-4 py-2 rounded-lg bg-[#163D2B] text-[#F7F6EF] text-xs font-medium hover:bg-[#287A50]"
                          >
                            Authorize Payout UPI for This Order
                          </button>
                        ) : (
                          <Link
                            to="/settings/payouts"
                            className="px-4 py-2 rounded-lg bg-[#163D2B] text-[#F7F6EF] text-xs font-medium hover:bg-[#287A50]"
                          >
                            Save UPI ID in Settings
                          </Link>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {isAssignedPartnerOrAdmin && (
                <UpiQrCard
                  direction="partner_pays"
                  externalUpiEnabled={resolvedUpi.enabled}
                  confirmedVpa={resolvedUpi.confirmedVpa}
                  recipientName={resolvedUpi.recipientName}
                  amountPaise={resolvedUpi.amountPaise}
                  referenceCode={order.referenceCode}
                  isDemoOrder={order.isDemoData}
                  disabledReason={resolvedUpi.reason}
                  onExternalInitiated={() =>
                    void handleCitizenAction(
                      () =>
                        updatePickupPayment({
                          requestId: order.id,
                          paymentStatus: 'initiated_externally',
                          note: 'Partner opened external UPI payout link.',
                        }),
                      'External UPI payout app opened.'
                    )
                  }
                />
              )}
            </div>
          )}

        {/* Direction B: Citizen Pays Partner */}
        {order.paymentDirection === 'citizen_pays' &&
          order.paymentMethod === 'upi' &&
          !['cancelled', 'rejected'].includes(order.status) && (
            <div className="space-y-3">
              <UpiQrCard
                direction="citizen_pays"
                externalUpiEnabled={resolvedUpi.enabled}
                confirmedVpa={resolvedUpi.confirmedVpa}
                recipientName={resolvedUpi.recipientName || partner?.name || 'ReLoop Verified Partner'}
                amountPaise={resolvedUpi.amountPaise}
                referenceCode={order.referenceCode}
                isDemoOrder={order.isDemoData}
                disabledReason={resolvedUpi.reason}
                onExternalInitiated={() =>
                  void handleCitizenAction(
                    () =>
                      updatePickupPayment({
                        requestId: order.id,
                        paymentStatus: 'initiated_externally',
                        note: 'Citizen opened external UPI initiation link.',
                      }),
                    'External payment app opened.'
                  )
                }
              />
            </div>
          )}

        {Boolean(order.finalPricePaise) &&
          order.paymentDirection !== 'none' &&
          order.paymentStatus !== 'manually_reconciled' &&
          order.status !== 'cancelled' && (
            <div className="p-4 rounded-xl bg-[#EFECE1] space-y-3">
              <p className="text-xs font-semibold text-[#163D2B]">
                Report External Payment Reference (UTR / Cash Receipt Note)
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={txRefInput}
                  onChange={(e) => setTxRefInput(e.target.value)}
                  placeholder="Enter UTR or receipt reference..."
                  className="flex-1 rounded-lg border border-[#242D28]/20 bg-white px-3 py-2 text-sm font-mono"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!txRefInput.trim()) return;
                    void handleCitizenAction(
                      () =>
                        updatePickupPayment({
                          requestId: order.id,
                          paymentStatus: 'reported_by_participant',
                          externalPaymentRef: txRefInput.trim(),
                          note: `Participant reported reference ${txRefInput.trim()} (awaiting verification).`,
                        }),
                      'External payment reference recorded as awaiting verification.'
                    );
                    setTxRefInput('');
                  }}
                  className="px-4 py-2 rounded-lg bg-[#163D2B] text-[#F7F6EF] text-sm font-medium"
                >
                  {local('Submit Reference', 'संदर्भ जमा करें')}
                </button>
              </div>
              <p className="text-xs text-[#55615A]">
                Submitting a reference marks status as reported by participant, not bank-verified settlement.
              </p>
            </div>
          )}

        {showDispute && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-950">
              <AlertCircle className="w-4 h-4" aria-hidden="true" />
              <span>Raise Collection or Payment Dispute</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value as typeof disputeReason)}
                className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm"
              >
                <option value="weight_mismatch">Weight Mismatch</option>
                <option value="price_disagreement">Price Disagreement</option>
                <option value="payment_unverified">Payment Unverified</option>
                <option value="missed_pickup">Missed Pickup</option>
                <option value="other">Other Issue</option>
              </select>
              <input
                type="text"
                value={disputeText}
                onChange={(e) => setDisputeText(e.target.value)}
                placeholder="Describe the issue clearly..."
                className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (disputeText.trim().length < 5) {
                  setActionErr('Enter at least 5 characters describing the dispute.');
                  return;
                }
                void handleCitizenAction(async () => {
                  await createDispute({
                    requestId: order.id,
                    reasonCode: disputeReason,
                    description: disputeText.trim(),
                  });
                  await transitionPickupStatus({
                    requestId: order.id,
                    toStatus: 'disputed',
                    note: `Dispute opened (${disputeReason}): ${disputeText.trim()}`,
                  });
                  setShowDispute(false);
                  setDisputeText('');
                }, 'Dispute logged for administrator review.');
              }}
              className="px-4 py-2 rounded-lg bg-[#163D2B] text-white text-xs font-medium"
            >
              Submit Dispute
            </button>
          </div>
        )}

        {/* Chronological Event Timeline */}
        <div className="pt-4 border-t border-[#242D28]/10 space-y-3">
          <h2 className="font-display text-lg font-semibold text-[#163D2B]">
            Chronological Lifecycle Audit Trail
          </h2>
          <div className="space-y-3">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="p-3.5 rounded-xl bg-[#F7F6EF] border border-[#242D28]/10 flex flex-wrap items-start justify-between gap-2 text-sm"
              >
                <div>
                  <p className="font-medium text-[#163D2B]">
                    {ev.toStatus.replace(/_/g, ' ')} ·{' '}
                    <span className="text-xs font-normal text-[#55615A]">by {ev.actorRole}</span>
                  </p>
                  {ev.note && <p className="text-xs text-[#55615A] mt-0.5">{ev.note}</p>}
                </div>
                <span className="text-xs font-mono text-[#55615A] tabular-nums">
                  {new Date(ev.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

