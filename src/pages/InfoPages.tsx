import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, BatteryWarning, HelpCircle, Scale } from 'lucide-react';

interface InfoPageProps {
  page: 'help' | 'about' | 'privacy' | 'terms' | 'not_found';
}

export const InfoPage: React.FC<InfoPageProps> = ({ page }) => {
  if (page === 'not_found') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <p className="text-xs font-mono uppercase tracking-wider text-[#287A50]">404</p>
        <h1 className="font-display text-3xl font-semibold text-[#163D2B]">Page not found</h1>
        <p className="text-sm text-[#55615A]">
          The route you opened does not exist in ReLoop.
        </p>
        <Link
          to="/"
          className="inline-flex px-5 py-2.5 rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      {page === 'help' && (
        <>
          <header className="space-y-2 border-b border-[#242D28]/10 pb-6">
            <h1 className="font-display text-3xl font-semibold text-[#163D2B] inline-flex items-center gap-2.5">
              <HelpCircle className="w-7 h-7 text-[#287A50]" aria-hidden="true" />
              <span>Help & Collection Safety</span>
            </h1>
            <p className="text-sm text-[#55615A]">
              Guidelines for preparing scrap, e-waste, repair, and donation pickups across Jabalpur.
            </p>
          </header>

          <section className="rounded-2xl bg-amber-50 border border-amber-200 p-6 space-y-2">
            <h2 className="font-semibold text-amber-950 inline-flex items-center gap-2">
              <BatteryWarning className="w-5 h-5" aria-hidden="true" />
              <span>Lithium Battery & Swollen Cell Protocol</span>
            </h2>
            <p className="text-sm text-amber-950/85 leading-relaxed">
              Never compress, puncture, or mix swollen lithium-ion batteries with household dry waste. Tape battery terminals and place them in a dry non-conductive container for isolated e-waste handover.
            </p>
          </section>

          <section className="rounded-2xl bg-white border border-[#242D28]/12 p-6 space-y-3 text-sm text-[#55615A]">
            <h2 className="font-display text-xl font-semibold text-[#163D2B]">
              Frequently Asked Questions
            </h2>
            <div>
              <p className="font-semibold text-[#163D2B]">How is scrap payout price finalized?</p>
              <p>
                Estimates are strictly indicative. Final amounts are computed only after on-site weighing by the collector and mutual confirmation in your order timeline.
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#163D2B]">Are UPI payments verified automatically?</p>
              <p>
                No. ReLoop does not run an automated bank-webhook gateway in this release. Payments initiated via external UPI apps or settled in cash remain marked unverified until manually reconciled.
              </p>
            </div>
          </section>
        </>
      )}

      {page === 'about' && (
        <>
          <header className="space-y-2 border-b border-[#242D28]/10 pb-6">
            <h1 className="font-display text-3xl font-semibold text-[#163D2B]">About ReLoop</h1>
            <p className="text-sm text-[#55615A]">
              Waste Less. Live Better. Circular resource recovery starting in Jabalpur, Madhya Pradesh.
            </p>
          </header>
          <div className="rounded-2xl bg-white border border-[#242D28]/12 p-6 space-y-4 text-sm text-[#55615A] leading-relaxed">
            <p>
              ReLoop connects households and small businesses with neighborhood scrap dealers, authorized e-waste recyclers, repair technicians, and community NGOs through transparent doorstep scheduling and verifiable lifecycle tracking.
            </p>
            <p>
              Every service category separates estimated figures from measured weights and documents real outcomes — repaired, donated, reused, or recycled — without fabricated sustainability claims.
            </p>
          </div>
        </>
      )}

      {page === 'privacy' && (
        <>
          <header className="space-y-2 border-b border-[#242D28]/10 pb-6">
            <h1 className="font-display text-3xl font-semibold text-[#163D2B] inline-flex items-center gap-2.5">
              <ShieldCheck className="w-7 h-7 text-[#287A50]" aria-hidden="true" />
              <span>Privacy Policy & Data Protection</span>
            </h1>
          </header>
          <div className="rounded-2xl bg-white border border-[#242D28]/12 p-6 space-y-4 text-sm text-[#55615A] leading-relaxed">
            <p>
              <strong className="text-[#163D2B]">Private Locations & Payouts:</strong> Exact street addresses, GPS coordinates, phone numbers, emails, and linked UPI IDs are stored in access-controlled private subcollections and are never published to the marketplace catalog.
            </p>
            <p>
              <strong className="text-[#163D2B]">Image EXIF Stripping:</strong> Uploaded and camera-captured images are re-encoded in-browser onto a fresh Canvas buffer before cloud upload so embedded camera EXIF/GPS metadata is removed.
            </p>
            <p>
              <strong className="text-[#163D2B]">Account Deletion:</strong> Signed-in users can remove their private payout profile, saved addresses, and account profile from Settings at any time.
            </p>
          </div>
        </>
      )}

      {page === 'terms' && (
        <>
          <header className="space-y-2 border-b border-[#242D28]/10 pb-6">
            <h1 className="font-display text-3xl font-semibold text-[#163D2B] inline-flex items-center gap-2.5">
              <Scale className="w-7 h-7 text-[#287A50]" aria-hidden="true" />
              <span>Terms of Use</span>
            </h1>
          </header>
          <div className="rounded-2xl bg-white border border-[#242D28]/12 p-6 space-y-4 text-sm text-[#55615A] leading-relaxed">
            <p>
              ReLoop coordinates reuse and collection requests. Prices are indicative until the parties agree on the final amount.
            </p>
            <p>
              Card and net-banking payment gateways are intentionally disabled in this release. Do not submit card numbers, CVVs, banking passwords, or UPI PINs anywhere on this site.
            </p>
          </div>
        </>
      )}
    </div>
  );
};
