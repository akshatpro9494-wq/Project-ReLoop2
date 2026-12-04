import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bookmark, Bell } from 'lucide-react';
import { useReLoop } from '../context/ReLoopContext';
import { calculateEnvironmentalMetrics } from '../lib/impact';
import { formatInrFromPaise } from '../lib/lifecycle';

interface DashboardAndImpactPageProps {
  mode: 'dashboard' | 'impact';
}

export const DashboardAndImpactPage: React.FC<DashboardAndImpactPageProps> = ({ mode }) => {
  const {
    demoMode,
    userProfile,
    pickupRequests,
    listings,
    savedListingIds,
    notifications,
    effectiveRole,
    firebaseUser,
  } = useReLoop();

  const personalRequests = useMemo(
    () => demoMode ? pickupRequests : pickupRequests.filter((request) => request.citizenUid === firebaseUser?.uid),
    [demoMode, firebaseUser?.uid, pickupRequests]
  );
  const metrics = useMemo(() => calculateEnvironmentalMetrics(personalRequests), [personalRequests]);
  const ledger = [
    ['Collected material', `${metrics.totalCollectedKg} kg`],
    ['Documented recycling', `${metrics.verifiedRecycledKg} kg`],
    ['Completed collections', metrics.completedCollectionsCount],
    ['Items donated', metrics.itemsDonatedCount],
    ['Items repaired', metrics.itemsRepairedCount],
    ['Items reused', metrics.itemsReusedCount],
    ['Recorded scrap earnings', formatInrFromPaise(metrics.recordedScrapEarningsPaise)],
  ];
  if (metrics.estimatedCo2eSavedKg !== null) ledger.push(['Estimated CO₂e avoided', `${metrics.estimatedCo2eSavedKg} kg`]);
  const unreadCount = notifications.filter((n) => !n.read).length;
  const maxBarKg = Math.max(
    1,
    ...metrics.materialBreakdown.map((m) => Math.max(m.collectedKg, m.recycledKg))
  );

  const activeRequests = personalRequests.filter(
    (r) => !['completed', 'cancelled', 'rejected'].includes(r.status)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#242D28]/10 pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-wider text-[#287A50]">
            {mode === 'dashboard' ? 'Citizen Workspace' : 'Environmental Accounting'}
            {__RELOOP_FIXTURES__ && demoMode && ' · Demonstration Dataset'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#163D2B]">
            {mode === 'dashboard'
              ? `Welcome${userProfile?.displayName ? `, ${userProfile.displayName}` : ''}`
              : 'Measured Circular Impact'}
          </h1>
          <p className="text-sm text-[#55615A] leading-relaxed">
            Collected weights and verified recycled weights are calculated separately from documented records without double-counting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/pickup"
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium hover:bg-[#287A50] transition-colors"
          >
            <span>Schedule Pickup</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <Link
            to="/listings/create"
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#242D28]/20 bg-white text-[#163D2B] text-sm font-medium hover:bg-[#EFECE1]"
          >
            <span>Post Item</span>
          </Link>
        </div>
      </header>

      <section aria-label="Personal sustainability ledger" className="impact-ledger">
        <dl>
          {ledger.map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
      </section>

      {/* Dashboard Quick Links & Active Collections */}
      {mode === 'dashboard' && (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl bg-white border border-[#242D28]/12 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#163D2B]">
                Active Collection Requests
              </h2>
              <Link to="/orders" className="text-xs font-medium text-[#287A50] hover:underline">
                View all ({personalRequests.length})
              </Link>
            </div>
            {activeRequests.length === 0 ? (
              <p className="text-sm text-[#55615A] py-4">
                No active pickups currently in progress. Schedule a collection anytime.
              </p>
            ) : (
              <div className="space-y-3">
                {activeRequests.slice(0, 4).map((req) => (
                  <Link
                    key={req.id}
                    to={`/orders/${req.id}`}
                    className="block p-4 rounded-xl bg-[#F7F6EF] border border-[#242D28]/10 hover:border-[#287A50]/50 transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-mono text-[#55615A] tabular-nums">
                          {req.referenceCode} · {req.serviceCategory} · {req.generalLocality}
                        </p>
                        <p className="font-medium text-[#163D2B]">{req.itemTitle}</p>
                      </div>
                      <span className="text-xs font-medium text-[#287A50]">
                        {req.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white border border-[#242D28]/12 p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#163D2B]">Workspace Shortcuts</h2>
            <div className="space-y-2.5 text-sm">
              <Link
                to="/saved"
                className="flex items-center justify-between p-3 rounded-xl bg-[#F7F6EF] hover:bg-[#EFECE1]"
              >
                <span className="inline-flex items-center gap-2 font-medium text-[#163D2B]">
                  <Bookmark className="w-4 h-4 text-[#287A50]" aria-hidden="true" />
                  Saved Marketplace Items
                </span>
                <span className="font-mono text-xs tabular-nums text-[#55615A]">
                  {savedListingIds.length}
                </span>
              </Link>
              <Link
                to="/notifications"
                className="flex items-center justify-between p-3 rounded-xl bg-[#F7F6EF] hover:bg-[#EFECE1]"
              >
                <span className="inline-flex items-center gap-2 font-medium text-[#163D2B]">
                  <Bell className="w-4 h-4 text-[#287A50]" aria-hidden="true" />
                  Notifications
                </span>
                <span className="font-mono text-xs tabular-nums text-[#55615A]">
                  {unreadCount} unread
                </span>
              </Link>
              <Link
                to="/settings/payouts"
                className="flex items-center justify-between p-3 rounded-xl bg-[#F7F6EF] hover:bg-[#EFECE1]"
              >
                <span className="font-medium text-[#163D2B]">Citizen UPI Payout Settings</span>
                <ArrowRight className="w-4 h-4 text-[#55615A]" aria-hidden="true" />
              </Link>
              <Link
                to="/settings/addresses"
                className="flex items-center justify-between p-3 rounded-xl bg-[#F7F6EF] hover:bg-[#EFECE1]"
              >
                <span className="font-medium text-[#163D2B]">Saved Jabalpur Addresses</span>
                <ArrowRight className="w-4 h-4 text-[#55615A]" aria-hidden="true" />
              </Link>
              {effectiveRole !== 'citizen' && (
                <Link
                  to={`/${effectiveRole}`}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#163D2B] text-[#F7F6EF]"
                >
                  <span className="font-medium capitalize">{effectiveRole} Portal</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              )}
              <div className="pt-2 text-xs text-[#55615A]">
                Marketplace active listings visible: {listings.filter((l) => l.status === 'active').length}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Material Breakdown Bar Visualization & Accessible Data Table */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white border border-[#242D28]/12 p-6 space-y-5">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#163D2B]">
              Material Recovery Breakdown
            </h2>
            <p className="text-xs text-[#55615A] mt-1">
              Comparing measured collected weight vs verified recycled weight per stream.
            </p>
          </div>

          {metrics.materialBreakdown.length === 0 ? (
            <p className="text-sm text-[#55615A] py-6">
              No weighed collections recorded yet. Weights appear after pickup verification.
            </p>
          ) : (
            <div className="space-y-4">
              {metrics.materialBreakdown.map((item) => {
                const collectedPct = Math.round((item.collectedKg / maxBarKg) * 100);
                const recycledPct = Math.round((item.recycledKg / maxBarKg) * 100);
                return (
                  <div key={item.material} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-medium text-[#163D2B]">
                      <span>{item.material}</span>
                      <span className="font-mono tabular-nums text-[#55615A]">
                        {item.collectedKg} kg collected · {item.recycledKg} kg recycled
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="h-2.5 w-full rounded-full bg-[#EFECE1] overflow-hidden">
                        <div
                          className="h-full bg-[#92785C] rounded-full transition-all duration-300"
                          style={{ width: `${collectedPct}%` }}
                        />
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[#EFECE1] overflow-hidden">
                        <div
                          className="h-full bg-[#287A50] rounded-full transition-all duration-300"
                          style={{ width: `${recycledPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
              <div className="flex items-center gap-5 pt-2 text-xs text-[#55615A]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#92785C]" aria-hidden="true" />
                  Collected Weight
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#287A50]" aria-hidden="true" />
                  Verified Recycled Weight
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Monthly Activity Table + Methodology */}
        <div className="rounded-2xl bg-white border border-[#242D28]/12 p-6 space-y-5">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#163D2B]">
              Monthly Activity & Methodology
            </h2>
            <p className="text-xs text-[#55615A] mt-1">{metrics.methodologyNote}</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#242D28]/12 text-xs text-[#55615A]">
                  <th className="py-2 pr-3 font-medium">Month</th>
                  <th className="py-2 px-3 font-medium">Completed</th>
                  <th className="py-2 px-3 font-medium">Collected</th>
                  <th className="py-2 pl-3 font-medium">Recycled</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#242D28]/10 font-mono tabular-nums text-xs">
                {metrics.monthlyActivity.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-4 font-sans text-[#55615A]">
                      No monthly records yet.
                    </td>
                  </tr>
                ) : (
                  metrics.monthlyActivity.map((row) => (
                    <tr key={row.month}>
                      <td className="py-2.5 pr-3 text-[#163D2B] font-medium">{row.month}</td>
                      <td className="py-2.5 px-3">{row.collections}</td>
                      <td className="py-2.5 px-3">{row.collectedKg} kg</td>
                      <td className="py-2.5 pl-3 text-[#287A50] font-semibold">
                        {row.recycledKg} kg
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
