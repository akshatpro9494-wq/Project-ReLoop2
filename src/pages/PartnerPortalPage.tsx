import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, FileCheck2, IndianRupee, UserCheck } from 'lucide-react';
import { useReLoop } from '../context/ReLoopContext';
import { UpiQrCard } from '../features/payments/UpiQrCard';
import { formatUserError } from '../lib/firebaseErrors';
import { formatInrFromPaise } from '../lib/lifecycle';
import { resolveRecipientUpiForOrder } from '../lib/payments';
import type { ProcessingOutcome } from '../types/domain';

export const PartnerPortalPage: React.FC = () => {
  const language = useReLoop().lang;
  const local = (english: string, hindi: string) => (language === 'hi' ? hindi : english);
  const {
    effectiveRole,
    staffPartnerId,
    staffMembers,
    demoMode,
    setDemoPortalRole,
    operationalConfig,
    partners,
    pickupRequests,
    payoutAuthorizationsByRequest,
    loadPayoutAuthorization,
    transitionPickupStatus,
    updatePickupPayment,
    updatePartnerConfig,
  } = useReLoop();

  const [priceInputs, setPriceInputs] = useState<Record<string, string>>({});
  const [collectorInputs, setCollectorInputs] = useState<Record<string, string>>({});
  const [outcomeInputs, setOutcomeInputs] = useState<Record<string, ProcessingOutcome>>({});
  const [reconRefInputs, setReconRefInputs] = useState<Record<string, string>>({});
  const [openPayoutUpiId, setOpenPayoutUpiId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [acting, setActing] = useState(false);

  if (effectiveRole !== 'partner' && effectiveRole !== 'admin') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 space-y-4">
        <div className="p-8 rounded-2xl bg-white border border-[#242D28]/12 space-y-4">
          <h1 className="font-display text-2xl font-semibold text-[#163D2B]">
            {local('Partner Portal Access Restricted', 'भागीदार कार्यक्षेत्र तक सीमित पहुँच')}
          </h1>
          <p className="text-sm text-[#55615A]">
            Partner operations require an authorized partner record in /staff/{'{uid}'}.
            {__RELOOP_FIXTURES__ && demoMode &&
              ' In Public Demonstration Mode, you can preview the Partner Portal below.'}
          </p>
          <div className="flex flex-wrap gap-3">
            {__RELOOP_FIXTURES__ && demoMode && (
              <button
                type="button"
                onClick={() => setDemoPortalRole('partner')}
                className="px-4 py-2.5 rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium"
              >
                Switch to Partner (Demo)
              </button>
            )}
            <Link
              to="/"
              className="px-4 py-2.5 rounded-xl border border-[#242D28]/20 text-sm font-medium text-[#163D2B]"
            >
              {local('Return Home', 'मुख्य पृष्ठ पर लौटें')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const primaryPartner = demoMode ? partners[0] : partners.find((partner) => partner.id === staffPartnerId);

  const filtered = pickupRequests.filter(
    (request) =>
      (!status || request.status === status) &&
      [request.referenceCode, request.itemTitle, request.generalLocality].some((value) =>
        value.toLowerCase().includes(search.trim().toLowerCase())
      )
  );
  const lastPage = Math.max(0, Math.ceil(filtered.length / 8) - 1);
  const visiblePage = Math.min(lastPage, page);
  const visible = filtered.slice(visiblePage * 8, visiblePage * 8 + 8);
  const queue = (
    <section className="queue-filters" aria-label="Partner collection queue">
      <label>
        Search requests
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(0);
          }}
        />
      </label>
      <label>
        Status
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(0);
          }}
        >
          <option value="">{local('All statuses', 'सभी स्थितियाँ')}</option>
          {[...new Set(pickupRequests.map((request) => request.status))].sort().map((value) => (
            <option key={value} value={value}>
              {value.replaceAll('_', ' ')}
            </option>
          ))}
        </select>
      </label>
      <p role="status">{filtered.length} matching requests</p>
      {lastPage > 0 && (
        <div className="flex gap-2">
          <button type="button" className="action-secondary" disabled={visiblePage === 0} onClick={() => setPage(visiblePage - 1)}>
            {local('Previous', 'पिछला')}
          </button>
          <button type="button" className="action-secondary" disabled={visiblePage === lastPage} onClick={() => setPage(visiblePage + 1)}>
            {local('Next', 'अगला')}
          </button>
        </div>
      )}
    </section>
  );

  const runAction = async (fn: () => Promise<void>, okText: string) => {
    if (acting) return;
    setActing(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      await fn();
      setFeedback(okText);
    } catch (err) {
      setErrorMsg(formatUserError(err, 'Partner operation failed.'));
    } finally {
      setActing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#242D28]/10 pb-6">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-[#287A50]">
            Recycler · Scrap Dealer · Repair · NGO Facility
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#163D2B]">{local('Partner Portal', 'भागीदार कार्यक्षेत्र')}</h1>
          <p className="text-sm text-[#55615A]">
            Accept requests, assign field collectors, propose verified post-weighing prices, initiate citizen UPI payouts, reconcile payments, and log circular outcomes.
          </p>
        </div>

        {primaryPartner && (
          <button
            type="button"
            onClick={() =>
              void runAction(
                () =>
                  updatePartnerConfig(primaryPartner.id, {
                    available: !primaryPartner.available,
                  }),
                `Facility availability set to ${!primaryPartner.available ? 'Accepting Pickups' : 'Paused'}.`
              )
            }
            className={`px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-medium border ${
              primaryPartner.available
                ? 'bg-[#CDE89A]/40 border-[#287A50]/40 text-[#163D2B]'
                : 'bg-white border-[#242D28]/20 text-[#55615A]'
            }`}
          >
            {primaryPartner.name}: {primaryPartner.available ? 'Accepting Pickups' : 'Paused'}
          </button>
        )}
      </header>

      {queue}
      {feedback && (
        <div role="status" className="p-3.5 rounded-xl bg-[#CDE89A]/40 text-xs font-medium text-[#163D2B] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#287A50] shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}
      {errorMsg && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
          {errorMsg}
        </div>
      )}

      <div className="space-y-4">
        {visible.map((req) => {
          const defaultRupees = String(Math.round((req.proposedPricePaise ?? req.indicativePricePaise) / 100));
          const priceRupees = priceInputs[req.id] ?? defaultRupees;
          const selectedOutcome = outcomeInputs[req.id] ?? 'recycled';
          const reconRef = reconRefInputs[req.id] ?? req.externalPaymentRef ?? '';
          const facilityCollectors = staffMembers.filter(
            (s) => s.active && s.role === 'collector' && s.partnerId === req.partnerId
          );
          const collectorSelection =
            collectorInputs[req.id] ?? req.collectorUid ?? facilityCollectors[0]?.uid ?? '';
          const payoutAuth = payoutAuthorizationsByRequest[req.id] ?? null;
          const partnerRecord = partners.find((p) => p.id === req.partnerId);
          const resolvedPayout = resolveRecipientUpiForOrder({
            order: req,
            partner: partnerRecord,
            operationalConfig,
            payoutAuthorization: payoutAuth,
          });

          return (
            <article key={req.id} className="border-b border-[#242D28]/15 py-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-mono text-[#55615A] tabular-nums">
                    {req.referenceCode} · {req.serviceCategory} · {req.generalLocality}
                  </p>
                  <h2 className="font-display text-xl font-semibold text-[#163D2B]">{req.itemTitle}</h2>
                  <p className="text-xs text-[#55615A]">
                    Weight:{' '}
                    {typeof req.actualWeightKg === 'number'
                      ? `${req.actualWeightKg} kg verified`
                      : `${req.estimatedWeightKg ?? '—'} kg estimated`}
                    {typeof req.unitCount === 'number' ? ` · Units: ${req.unitCount}` : ''} · Payment:{' '}
                    {req.paymentMethod.replace(/_/g, ' ')} ({req.paymentStatus.replace(/_/g, ' ')})
                    {req.collectorUid ? ` · Collector UID: ${req.collectorUid}` : ''}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-sm font-semibold text-[#287A50]">{req.status.replace(/_/g, ' ')}</p>
                  <p className="text-xs font-mono text-[#163D2B] tabular-nums">
                    {typeof req.finalPricePaise === 'number'
                      ? `Final: ${formatInrFromPaise(req.finalPricePaise)}`
                      : `Indicative: ${formatInrFromPaise(req.indicativePricePaise)}`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#242D28]/10">
                {(req.status === 'requested' || req.status === 'awaiting_partner_acceptance') && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(
                          () =>
                            transitionPickupStatus({
                              requestId: req.id,
                              toStatus: 'accepted',
                              note: 'Facility accepted pickup request.',
                            }),
                          `Accepted ${req.referenceCode}.`
                        )
                      }
                      className="px-4 py-2 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-xs font-medium"
                    >
                      Accept Request
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(
                          () =>
                            transitionPickupStatus({
                              requestId: req.id,
                              toStatus: 'rejected',
                              note: 'Facility unable to service slot.',
                            }),
                          `Rejected ${req.referenceCode}.`
                        )
                      }
                      className="px-4 py-2 min-h-[44px] rounded-xl border border-red-300 text-red-700 text-xs font-medium"
                    >
                      Decline
                    </button>
                  </>
                )}

                {(req.status === 'accepted' || req.status === 'scheduled') && (
                  <div className="flex flex-wrap items-center gap-2">
                    {facilityCollectors.length > 0 ? (
                      <select
                        value={collectorSelection}
                        onChange={(e) =>
                          setCollectorInputs((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        aria-label={`Assign collector for ${req.referenceCode}`}
                        className="rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] px-2.5 py-2 text-xs"
                      >
                        {facilityCollectors.map((c) => (
                          <option key={c.uid} value={c.uid}>
                            {c.displayName || c.uid} ({c.uid.slice(0, 8)}…)
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={collectorSelection}
                        onChange={(e) =>
                          setCollectorInputs((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        placeholder="Collector UID"
                        aria-label={`Collector UID for ${req.referenceCode}`}
                        className="rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] px-2.5 py-2 text-xs font-mono"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (!collectorSelection.trim()) {
                          setErrorMsg('Select or enter an active collector UID before assigning.');
                          return;
                        }
                        void runAction(
                          () =>
                            transitionPickupStatus({
                              requestId: req.id,
                              toStatus: 'collector_assigned',
                              collectorUid: collectorSelection.trim(),
                              note: `Assigned collector ${collectorSelection.trim()} to pickup.`,
                            }),
                          `Collector assigned for ${req.referenceCode}.`
                        );
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-xs font-medium"
                    >
                      <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Assign Collector</span>
                    </button>
                  </div>
                )}

                {req.status === 'weight_recorded' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1 text-xs">
                      <IndianRupee className="w-3.5 h-3.5 text-[#287A50]" aria-hidden="true" />
                      <input
                        type="number"
                        min="0"
                        value={priceRupees}
                        onChange={(e) => setPriceInputs((prev) => ({ ...prev, [req.id]: e.target.value }))}
                        aria-label={`Propose final price in INR for ${req.referenceCode}`}
                        className="w-24 rounded-lg border border-[#242D28]/20 px-2.5 py-1.5 text-xs font-mono"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const paise = Math.round(Number(priceRupees) * 100);
                        if (!Number.isFinite(paise) || paise < 0) return;
                        void runAction(
                          () =>
                            transitionPickupStatus({
                              requestId: req.id,
                              toStatus: 'final_price_proposed',
                              proposedPricePaise: paise,
                              note: `Partner proposed final price ${formatInrFromPaise(paise)}.`,
                            }),
                          `Proposed ${formatInrFromPaise(paise)} for ${req.referenceCode}.`
                        );
                      }}
                      className="px-4 py-2 min-h-[44px] rounded-xl bg-[#287A50] text-white text-xs font-medium"
                    >
                      Propose Final Price
                    </button>
                  </div>
                )}

                {req.paymentDirection === 'partner_pays' &&
                  req.paymentMethod === 'upi' &&
                  (req.finalPricePaise ?? 0) > 0 &&
                  req.paymentStatus !== 'manually_reconciled' &&
                  !['cancelled', 'rejected'].includes(req.status) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (openPayoutUpiId === req.id) {
                          setOpenPayoutUpiId(null);
                          return;
                        }
                        void loadPayoutAuthorization(req.id).then(() => setOpenPayoutUpiId(req.id));
                      }}
                      className="px-3.5 py-2 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-xs font-medium"
                    >
                      {openPayoutUpiId === req.id ? 'Hide Citizen Payout UPI' : 'Pay Citizen via UPI'}
                    </button>
                  )}

                {req.paymentDirection !== 'none' &&
                  req.paymentStatus !== 'manually_reconciled' &&
                  !['cancelled', 'rejected'].includes(req.status) && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={reconRef}
                        onChange={(e) => setReconRefInputs((prev) => ({ ...prev, [req.id]: e.target.value }))}
                        placeholder="UTR / Cash Voucher Ref"
                        className="rounded-lg border border-[#242D28]/20 px-2.5 py-1.5 text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void runAction(
                            () =>
                              updatePickupPayment({
                                requestId: req.id,
                                paymentStatus: 'manually_reconciled',
                                externalPaymentRef: reconRef.trim() || 'CASH-RECONCILED',
                                note: `Partner manually reconciled external payment (${reconRef.trim() || 'cash receipt'}).`,
                              }),
                            `Payment manually reconciled for ${req.referenceCode}.`
                          )
                        }
                        className="px-3.5 py-2 min-h-[44px] rounded-xl border border-[#287A50] text-[#163D2B] text-xs font-medium hover:bg-[#CDE89A]/30"
                      >
                        Record Manual Reconciliation
                      </button>
                    </div>
                  )}

                {req.status === 'material_handed_over' && (
                  <button
                    type="button"
                    onClick={() =>
                      void runAction(
                        () =>
                          transitionPickupStatus({
                            requestId: req.id,
                            toStatus: 'processing_in_progress',
                            note: 'Material intake started at facility.',
                          }),
                        `${req.referenceCode} moved to processing in progress.`
                      )
                    }
                    className="px-3.5 py-2 min-h-[44px] rounded-xl border border-[#242D28]/20 text-[#163D2B] text-xs font-medium hover:bg-[#EFECE1]"
                  >
                    Start Processing
                  </button>
                )}

                {(req.status === 'material_handed_over' || req.status === 'processing_in_progress') && (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={selectedOutcome}
                      onChange={(e) =>
                        setOutcomeInputs((prev) => ({
                          ...prev,
                          [req.id]: e.target.value as ProcessingOutcome,
                        }))
                      }
                      className="rounded-lg border border-[#242D28]/20 px-2.5 py-2 text-xs bg-[#F7F6EF]"
                    >
                      <option value="recycled">Outcome: Recycled</option>
                      <option value="repaired">Outcome: Repaired</option>
                      <option value="donated">Outcome: Donated</option>
                      <option value="reused">Outcome: Reused</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(
                          async () => {
                            await transitionPickupStatus({
                              requestId: req.id,
                              toStatus: 'completed',
                              outcome: selectedOutcome,
                              note: `Partner verified circular outcome (${selectedOutcome}) and finalized collection.`,
                            });
                          },
                          `${req.referenceCode} documented as ${selectedOutcome} and completed.`
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-xs font-medium"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Complete & Log Outcome</span>
                    </button>
                  </div>
                )}

                <Link
                  to={`/orders/${req.id}`}
                  className="text-xs font-medium text-[#55615A] hover:text-[#163D2B] ml-auto"
                >
                  View Record →
                </Link>
              </div>

              {openPayoutUpiId === req.id && (
                <div className="pt-2">
                  <UpiQrCard
                    direction="partner_pays"
                    externalUpiEnabled={resolvedPayout.enabled}
                    confirmedVpa={resolvedPayout.confirmedVpa}
                    recipientName={resolvedPayout.recipientName}
                    amountPaise={resolvedPayout.amountPaise}
                    referenceCode={req.referenceCode}
                    isDemoOrder={req.isDemoData}
                    disabledReason={resolvedPayout.reason}
                    onExternalInitiated={() =>
                      void runAction(
                        () =>
                          updatePickupPayment({
                            requestId: req.id,
                            paymentStatus: 'initiated_externally',
                            note: 'Partner opened external UPI payout link.',
                          }),
                        `External UPI payout opened for ${req.referenceCode}.`
                      )
                    }
                  />
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};

