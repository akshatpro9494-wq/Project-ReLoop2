import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { useReLoop } from '../context/ReLoopContext';
import { formatInrFromPaise } from '../lib/lifecycle';

export const OrdersPage: React.FC<{ trackMode?: boolean }> = ({ trackMode = false }) => {
  const language = useReLoop().lang;
  const local = (english: string, hindi: string) => language === 'hi' ? hindi : english;
  const [searchParams] = useSearchParams();
  const { pickupRequests, partners } = useReLoop();

  const [queryText, setQueryText] = useState(searchParams.get('ref') || '');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>('all');

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return pickupRequests.filter((req) => {
      if (statusFilter === 'active' && ['completed', 'cancelled', 'rejected'].includes(req.status)) {
        return false;
      }
      if (statusFilter === 'completed' && req.status !== 'completed') {
        return false;
      }
      if (q) {
        return (
          req.referenceCode.toLowerCase().includes(q) ||
          req.itemTitle.toLowerCase().includes(q) ||
          req.generalLocality.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [pickupRequests, queryText, statusFilter]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-[0.12em] text-[#92785C] font-medium">
            {local("Collection Lifecycle & Tracking", "पिकअप की स्थिति")}
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#163D2B]">
            {trackMode ? local("Track a Collection", "पिकअप की स्थिति देखें") : local("Your Collection Orders", "आपके पिकअप अनुरोध")}
          </h1>
          <p className="text-sm text-[#55615A]">
            Distinguishes scheduled requests, collector progress, verified weight, external payment
            state, and documented recycling or repair outcomes.
          </p>
        </div>

        <Link
          to="/pickup"
          className="px-5 py-2.5 min-h-[44px] inline-flex items-center rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium hover:bg-[#287A50]"
        >
          {local("Schedule New Pickup", "नया पिकअप तय करें")}
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-[#242D28]/12">
        <div className="relative flex-1 min-w-[220px]">
          <label htmlFor="orders-search" className="sr-only">
            {local("Search by reference code or item", "संदर्भ संख्या या वस्तु से खोजें")}
          </label>
          <Search
            className="w-4 h-4 text-[#55615A] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            id="orders-search"
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Filter by reference (RLP-JBP-...), item, or locality..."
            className="w-full rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] pl-9 pr-3 py-2 text-sm"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#EFECE1]">
          {(['all', 'active', 'completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                statusFilter === tab
                  ? 'bg-white text-[#163D2B] shadow-sm'
                  : 'text-[#55615A] hover:text-[#163D2B]'
              }`}
            >
              {tab === 'all' ? 'All' : tab === 'active' ? 'In Progress' : 'Completed'}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#242D28]/12 p-10 text-center space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#163D2B]">
            No collection records match your filter
          </h2>
          <p className="text-sm text-[#55615A]">
            Schedule a pickup or clear your search filter to inspect active orders.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((req) => {
            const partner = partners.find((p) => p.id === req.partnerId);
            return (
              <Link
                key={req.id}
                to={`/orders/${req.id}`}
                className="block rounded-2xl bg-white border border-[#242D28]/12 p-5 sm:p-6 hover:border-[#287A50]/60 transition-colors"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="text-xs text-[#55615A] font-mono tabular-nums">
                      <span>{req.referenceCode}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-sans">{req.serviceCategory}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-sans">{req.generalLocality}</span>
                      {__RELOOP_FIXTURES__ && req.isDemoData && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="font-sans text-[#92785C]">Demo Order</span>
                        </>
                      )}
                    </p>
                    <h2 className="font-display text-lg font-semibold text-[#163D2B]">
                      {req.itemTitle}
                    </h2>
                    <p className="text-xs text-[#55615A]">
                      Partner: {partner?.name || req.partnerId} · Slot: {req.slotDate} ({req.slotWindow})
                    </p>
                  </div>

                  <div className="text-right space-y-1">
                    <p className="text-sm font-semibold text-[#287A50]">
                      {req.status.replace(/_/g, ' ')}
                    </p>
                    <p className="text-xs font-mono text-[#163D2B] tabular-nums">
                      {typeof req.finalPricePaise === 'number'
                        ? `Final: ${formatInrFromPaise(req.finalPricePaise)}`
                        : `Est: ${formatInrFromPaise(req.indicativePricePaise)}`}
                    </p>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#163D2B]">
                      <span>Inspect Timeline</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};
