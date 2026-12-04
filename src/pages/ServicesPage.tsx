import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Cpu,
  Gift,
  Recycle,
  RefreshCw,
  Scale,
  Wrench,
} from 'lucide-react';
import { useReLoop } from '../context/ReLoopContext';
import { formatInrFromPaise } from '../lib/lifecycle';
import type { ServiceCategory } from '../types/domain';

interface CategorySpec {
  id: ServiceCategory;
  icon: React.ComponentType<{ className?: string }>;
  acceptedItems: string[];
  guidance: string[];
  safetyNotice?: string;
}

const CATEGORY_SPECS: Record<ServiceCategory, CategorySpec> = {
  recycle: {
    id: 'recycle',
    icon: Recycle,
    acceptedItems: ['Newspaper & office paper', 'Corrugated cardboard', 'PET & HDPE plastics', 'Glass bottles & jars', 'Clean tin & steel cans'],
    guidance: [
      'Rinse food containers lightly and let dry before bundling.',
      'Keep paper and cardboard separate from glass and wet waste.',
      'Documented recycling weights are logged separately from collected weights.',
    ],
  },
  'e-waste': {
    id: 'e-waste',
    icon: Cpu,
    acceptedItems: ['Smartphones & tablets', 'Laptops & desktops', 'Monitors & peripherals', 'Small kitchen/home appliances', 'Spent batteries (isolated)'],
    guidance: [
      'Sign out of accounts and perform a factory reset or drive wipe before handover.',
      'Hazardous or swollen cells are routed strictly to equipped authorized partners.',
    ],
    safetyNotice:
      'Mandatory Battery Safety: Tape battery terminals with non-conductive tape, isolate swollen or damaged lithium-ion cells in a dry non-conductive container, and never crush, puncture, or compact electronics.',
  },
  donate: {
    id: 'donate',
    icon: Gift,
    acceptedItems: ['Textbooks & literature', 'Clean wearable clothing', 'Usable furniture', 'Working small electronics', 'Clean kitchenware'],
    guidance: [
      'Donate only clean, usable goods suitable for direct household reuse.',
      'Participating NGOs confirm acceptance and document handover receipts.',
    ],
  },
  repair: {
    id: 'repair',
    icon: Wrench,
    acceptedItems: ['Small home appliances', 'Laptops & desktop hardware', 'Audio equipment & lamps', 'Wooden furniture joinery'],
    guidance: [
      'Describe the defect clearly and attach photographs for initial inspection.',
      'Technicians provide indicative quotations after physical assessment; photographs never guarantee repairability.',
    ],
  },
  exchange: {
    id: 'exchange',
    icon: RefreshCw,
    acceptedItems: ['Books & study material', 'Home decor & lamps', 'Furniture & storage', 'Sports & hobby gear'],
    guidance: [
      'Public listings display only your generalized Jabalpur locality (e.g. Napier Town).',
      'Private street addresses and contact details stay protected until mutual confirmation.',
    ],
  },
  'sell-scrap': {
    id: 'sell-scrap',
    icon: Scale,
    acceptedItems: ['Bundled newspapers & kraft cartons', 'Sorted rigid plastics', 'Iron, steel & cast metal', 'Aluminum cans & frames', 'Copper wiring'],
    guidance: [
      'Indicative prices per kg are shown upfront; final payouts depend on actual measured weight.',
      'You must confirm the final weight and price before external UPI or cash settlement is recorded.',
    ],
  },
};

export const ServicesPage: React.FC<{ activeCategory?: ServiceCategory }> = ({ activeCategory }) => {
  const { t, partners } = useReLoop();

  const categoriesToShow: ServiceCategory[] = activeCategory
    ? [activeCategory]
    : ['recycle', 'e-waste', 'donate', 'repair', 'exchange', 'sell-scrap'];

  const scrapRates =
    partners.find((p) => p.categories.includes('sell-scrap'))?.indicativePricing || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="space-y-2 max-w-2xl">
        <p className="text-xs uppercase tracking-[0.12em] text-[#92785C] font-medium">
          ReLoop Jabalpur Services
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#163D2B]">
          {activeCategory ? t.categories[activeCategory].title : 'Six Circular Economy Services'}
        </h1>
        <p className="text-sm sm:text-base text-[#55615A]">
          {activeCategory
            ? t.categories[activeCategory].subtitle
            : 'Category-specific workflows for responsible recycling, e-waste handling, donations, repairs, exchanges, and weighed scrap sales.'}
        </p>
      </div>

      {/* Category Filter Strip */}
      <div className="flex flex-wrap gap-2">
        <Link
          to="/services"
          className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
            !activeCategory ? 'bg-[#163D2B] text-[#F7F6EF]' : 'bg-[#EFECE1] text-[#242D28]'
          }`}
        >
          All Services
        </Link>
        {(['recycle', 'e-waste', 'donate', 'repair', 'exchange', 'sell-scrap'] as ServiceCategory[]).map(
          (cat) => (
            <Link
              key={cat}
              to={`/${cat}`}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                activeCategory === cat
                  ? 'bg-[#163D2B] text-[#F7F6EF]'
                  : 'bg-[#EFECE1] text-[#242D28] hover:bg-[#CDE89A]/40'
              }`}
            >
              {t.categories[cat].title}
            </Link>
          )
        )}
      </div>

      <div className="space-y-8">
        {categoriesToShow.map((cat) => {
          const spec = CATEGORY_SPECS[cat];
          const Icon = spec.icon;
          const copy = t.categories[cat];

          return (
            <section
              key={cat}
              className="rounded-2xl bg-white border border-[#242D28]/12 p-6 sm:p-8 space-y-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#EFECE1] text-[#163D2B] flex items-center justify-center shrink-0">
                    <Icon className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#163D2B]">
                      {copy.title}
                    </h2>
                    <p className="text-sm text-[#55615A] mt-1">{copy.subtitle}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link
                    to={`/pickup?category=${cat}`}
                    className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium hover:bg-[#287A50]"
                  >
                    <span>Schedule {copy.title}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  {(cat === 'exchange' || cat === 'donate' || cat === 'sell-scrap') && (
                    <Link
                      to={`/listings/create?category=${cat}`}
                      className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#242D28]/20 text-sm font-medium text-[#163D2B] hover:bg-[#EFECE1]"
                    >
                      Post Marketplace Listing
                    </Link>
                  )}
                </div>
              </div>

              {spec.safetyNotice && (
                <div
                  role="note"
                  className="p-4 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-3 text-sm text-amber-950"
                >
                  <AlertTriangle className="w-5 h-5 shrink-0 text-amber-700 mt-0.5" aria-hidden="true" />
                  <p className="leading-relaxed">{spec.safetyNotice}</p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-[#242D28]/10">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#92785C] mb-2.5">
                    Accepted Materials & Items
                  </h3>
                  <ul className="space-y-1.5 text-sm text-[#242D28]">
                    {spec.acceptedItems.map((item) => (
                      <li key={item}>· {item}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#92785C] mb-2.5">
                    Handling & Integrity Rules
                  </h3>
                  <ul className="space-y-1.5 text-sm text-[#55615A]">
                    {spec.guidance.map((g) => (
                      <li key={g}>· {g}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {cat === 'sell-scrap' && scrapRates.length > 0 && (
                <div className="pt-4 border-t border-[#242D28]/10 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#163D2B]">
                      Indicative partner scrap rates
                    </h3>
                    <span className="text-xs text-[#92785C]">
                      Final price determined by measured scale weight
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-[#242D28]/15 text-xs text-[#55615A]">
                          <th className="py-2 pr-4 font-medium">Material</th>
                          <th className="py-2 pr-4 font-medium">Grade</th>
                          <th className="py-2 text-right font-medium">Indicative Rate</th>
                        </tr>
                      </thead>
                      <tbody>
                        {scrapRates.map((rate) => (
                          <tr key={rate.material} className="border-b border-[#242D28]/8">
                            <td className="py-2.5 pr-4 font-medium text-[#163D2B]">
                              {rate.material}
                            </td>
                            <td className="py-2.5 pr-4 text-[#55615A]">{rate.grade}</td>
                            <td className="py-2.5 text-right font-mono tabular-nums text-[#163D2B]">
                              {formatInrFromPaise(rate.ratePaise)} / {rate.unit}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};
