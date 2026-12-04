import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Scale, Truck } from 'lucide-react';
import { useReLoop } from '../context/ReLoopContext';
import { formatUserError } from '../lib/firebaseErrors';
import { formatInrFromPaise } from '../lib/lifecycle';

export const CollectorPortalPage: React.FC = () => {
  const language = useReLoop().lang;
  const local = (english: string, hindi: string) => (language === 'hi' ? hindi : english);
  const {
    effectiveRole,
    demoMode,
    setDemoPortalRole,
    pickupRequests,
    transitionPickupStatus,
  } = useReLoop();

  const [weightInputs, setWeightInputs] = useState<Record<string, string>>({});
  const [unitInputs, setUnitInputs] = useState<Record<string, string>>({});
  const [attemptNotes, setAttemptNotes] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [acting, setActing] = useState(false);

  if (effectiveRole !== 'collector' && effectiveRole !== 'admin') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 space-y-4">
        <div className="p-8 rounded-2xl bg-white border border-[#242D28]/12 space-y-4">
          <h1 className="font-display text-2xl font-semibold text-[#163D2B]">
            {local('Collector Portal Access Restricted', 'संग्रहकर्ता कार्यक्षेत्र तक सीमित पहुँच')}
          </h1>
          <p className="text-sm text-[#55615A]">
            Field collector dispatch requires an authorized collector credential in /staff/{'{uid}'}.
            {__RELOOP_FIXTURES__ && demoMode &&
              ' In Public Demonstration Mode, you can preview the Collector Portal using the role switcher below.'}
          </p>
          <div className="flex flex-wrap gap-3">
            {__RELOOP_FIXTURES__ && demoMode && (
              <button
                type="button"
                onClick={() => setDemoPortalRole('collector')}
                className="px-4 py-2.5 rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium"
              >
                Switch to Collector (Demo)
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
    <section className="queue-filters" aria-label="Collection queue">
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
      setErrorMsg(formatUserError(err, 'Unable to update collection status.'));
    } finally {
      setActing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#242D28]/10 pb-6">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-[#287A50]">
            Field Logistics · Jabalpur Dispatch
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#163D2B]">
            {local('Collector Portal', 'संग्रहकर्ता कार्यक्षेत्र')}
          </h1>
          <p className="text-sm text-[#55615A]">
            Accept assigned pickups, update arrival progress, record collection attempts or measured weight/units, and confirm partner handover.
          </p>
        </div>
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
          const weightVal =
            weightInputs[req.id] ??
            (req.actualWeightKg ? String(req.actualWeightKg) : req.estimatedWeightKg ? String(req.estimatedWeightKg) : '5');
          const unitVal = unitInputs[req.id] ?? (req.unitCount ? String(req.unitCount) : '');
          const attemptNoteVal = attemptNotes[req.id] ?? '';

          return (
            <article key={req.id} className="border-b border-[#242D28]/15 py-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-mono text-[#55615A] tabular-nums">
                    {req.referenceCode} · {req.serviceCategory} · {req.generalLocality}
                  </p>
                  <h2 className="font-display text-xl font-semibold text-[#163D2B]">{req.itemTitle}</h2>
                  <p className="text-xs text-[#55615A]">
                    Slot: {req.slotDate} ({req.slotWindow}) · Indicative: {formatInrFromPaise(req.indicativePricePaise)}
                    {typeof req.unitCount === 'number' ? ` · Units: ${req.unitCount}` : ''}
                  </p>
                  {req.privateLocation?.street && (
                    <p className="text-xs text-[#163D2B] font-medium">
                      Assigned Pickup Address: {req.privateLocation.street}, {req.privateLocation.locality}
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <span className="text-sm font-semibold text-[#287A50]">{req.status.replace(/_/g, ' ')}</span>
                  <p className="text-xs text-[#55615A]">
                    {typeof req.actualWeightKg === 'number'
                      ? `Measured: ${req.actualWeightKg} kg`
                      : `Estimated: ${req.estimatedWeightKg ?? '—'} kg`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#242D28]/10">
                {(req.status === 'requested' || req.status === 'awaiting_partner_acceptance') && (
                  <button
                    type="button"
                    onClick={() =>
                      void runAction(
                        () =>
                          transitionPickupStatus({
                            requestId: req.id,
                            toStatus: 'accepted',
                            note: 'Accepted by field collector.',
                          }),
                        `Accepted ${req.referenceCode}.`
                      )
                    }
                    className="px-4 py-2 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-xs font-medium"
                  >
                    Accept Pickup
                  </button>
                )}

                {(req.status === 'accepted' ||
                  req.status === 'scheduled' ||
                  req.status === 'collector_assigned' ||
                  req.status === 'collection_attempted') && (
                  <button
                    type="button"
                    onClick={() =>
                      void runAction(
                        () =>
                          transitionPickupStatus({
                            requestId: req.id,
                            toStatus: 'collector_en_route',
                            note: 'Collector dispatched and en route to Jabalpur pickup address.',
                          }),
                        `${req.referenceCode} marked En Route.`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl bg-[#287A50] text-white text-xs font-medium"
                  >
                    <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{req.status === 'collection_attempted' ? 'Re-dispatch En Route' : 'Mark En Route'}</span>
                  </button>
                )}

                {(req.status === 'collector_en_route' || req.status === 'collection_attempted') && (
                  <button
                    type="button"
                    onClick={() =>
                      void runAction(
                        () =>
                          transitionPickupStatus({
                            requestId: req.id,
                            toStatus: 'items_collected',
                            note: 'Items collected from citizen.',
                          }),
                        `${req.referenceCode} marked Items Collected.`
                      )
                    }
                    className="px-4 py-2 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-xs font-medium"
                  >
                    Confirm Items Collected
                  </button>
                )}

                {req.status === 'collector_en_route' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={attemptNoteVal}
                      onChange={(e) =>
                        setAttemptNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder="Attempt note (e.g. gate closed)..."
                      aria-label={`Collection attempt note for ${req.referenceCode}`}
                      className="rounded-lg border border-[#242D28]/20 px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(
                          () =>
                            transitionPickupStatus({
                              requestId: req.id,
                              toStatus: 'collection_attempted',
                              note: attemptNoteVal.trim() || 'Pickup attempted; citizen unavailable.',
                            }),
                          `${req.referenceCode} logged as Collection Attempted.`
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl border border-amber-300 bg-amber-50 text-amber-950 text-xs font-medium"
                    >
                      <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Mark Collection Attempted</span>
                    </button>
                  </div>
                )}

                {req.status === 'items_collected' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs text-[#163D2B]">
                      <Scale className="w-3.5 h-3.5 text-[#287A50]" aria-hidden="true" />
                      <input
                        type="number"
                        min="0.1"
                        step="0.1"
                        value={weightVal}
                        onChange={(e) => setWeightInputs((prev) => ({ ...prev, [req.id]: e.target.value }))}
                        aria-label={`Actual weight in kg for ${req.referenceCode}`}
                        className="w-24 rounded-lg border border-[#242D28]/20 px-2.5 py-1.5 text-xs font-mono"
                      />
                      <span>kg</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs text-[#163D2B]">
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={unitVal}
                        onChange={(e) => setUnitInputs((prev) => ({ ...prev, [req.id]: e.target.value }))}
                        placeholder="Units"
                        aria-label={`Verified unit count for ${req.referenceCode}`}
                        className="w-20 rounded-lg border border-[#242D28]/20 px-2.5 py-1.5 text-xs font-mono"
                      />
                      <span>units</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const parsedWeight = Number(weightVal);
                        if (!Number.isFinite(parsedWeight) || parsedWeight <= 0) {
                          setErrorMsg('Enter a valid positive weight in kg.');
                          return;
                        }
                        const parsedUnits = unitVal.trim() ? Math.round(Number(unitVal)) : undefined;
                        if (parsedUnits !== undefined && (!Number.isInteger(parsedUnits) || parsedUnits <= 0)) {
                          setErrorMsg('Unit count must be a positive whole number.');
                          return;
                        }
                        void runAction(
                          () =>
                            transitionPickupStatus({
                              requestId: req.id,
                              toStatus: 'weight_recorded',
                              actualWeightKg: parsedWeight,
                              unitCount: parsedUnits,
                              note: `Collector recorded verified weight: ${parsedWeight} kg${parsedUnits ? ` (${parsedUnits} units)` : ''}.`,
                            }),
                          `Weight ${parsedWeight} kg recorded for ${req.referenceCode}.`
                        );
                      }}
                      className="px-4 py-2 min-h-[44px] rounded-xl bg-[#287A50] text-white text-xs font-medium"
                    >
                      Record Verified Weight
                    </button>
                  </div>
                )}

                {(req.status === 'weight_recorded' || req.status === 'final_price_accepted') && (
                  <button
                    type="button"
                    onClick={() =>
                      void runAction(
                        () =>
                          transitionPickupStatus({
                            requestId: req.id,
                            toStatus: 'material_handed_over',
                            note: 'Material physically handed over to authorized Jabalpur facility.',
                          }),
                        `${req.referenceCode} handed over to partner facility.`
                      )
                    }
                    className="px-4 py-2 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-xs font-medium"
                  >
                    Hand Over to Partner
                  </button>
                )}

                <Link
                  to={`/orders/${req.id}`}
                  className="text-xs font-medium text-[#55615A] hover:text-[#163D2B] ml-auto"
                >
                  Open Timeline →
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

