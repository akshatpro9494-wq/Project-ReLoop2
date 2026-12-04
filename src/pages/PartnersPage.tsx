import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Building2, CheckCircle2, Clock, MapPin } from 'lucide-react';
import { useReLoop } from '../context/ReLoopContext';
import { SafeImage } from '../components/SafeImage';
import { formatUserError } from '../lib/firebaseErrors';
import { JABALPUR_LOCALITIES } from '../lib/jabalpur';
import { formatInrFromPaise } from '../lib/lifecycle';
import { partnerApplicationSchema } from '../schemas/reloop';
import type { OrganizationType, ServiceCategory } from '../types/domain';

const ALL_CATEGORIES: { id: ServiceCategory; label: string }[] = [
  { id: 'recycle', label: 'Recycle' },
  { id: 'e-waste', label: 'E-Waste' },
  { id: 'donate', label: 'Donate' },
  { id: 'repair', label: 'Repair' },
  { id: 'exchange', label: 'Exchange' },
  { id: 'sell-scrap', label: 'Sell Scrap' },
];

export const PartnersPage: React.FC<{ defaultApplyOpen?: boolean }> = ({ defaultApplyOpen = false }) => {
  const language = useReLoop().lang;
  const local = (english: string, hindi: string) => (language === 'hi' ? hindi : english);
  const { id } = useParams<{ id?: string }>();
  const { partners, firebaseUser, demoMode, submitPartnerApplication } = useReLoop();

  const [categoryFilter, setCategoryFilter] = useState<ServiceCategory | 'all'>('all');
  const [zoneFilter, setZoneFilter] = useState<string>('all');

  const [showApplyForm, setShowApplyOpen] = useState(defaultApplyOpen);
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState<OrganizationType>('recycler');
  const [selectedCategories, setSelectedCategories] = useState<ServiceCategory[]>(['recycle', 'sell-scrap']);
  const [selectedZones, setSelectedZones] = useState<string[]>([JABALPUR_LOCALITIES[0]]);
  const [description, setDescription] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [contactEmail, setContactEmail] = useState(firebaseUser?.email || '');
  const [contactPhone, setContactPhone] = useState('');
  const [proposedUpiVpa, setProposedUpiVpa] = useState('');
  const [proposedUpiName, setProposedUpiName] = useState('');
  const [notes, setNotes] = useState('');
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applySuccess, setApplySuccess] = useState<string | null>(null);

  const selectedPartner = id ? partners.find((p) => p.id === id) : undefined;

  const verifiedPartners = useMemo(() => {
    return partners.filter((p) => {
      if (!p.active || !p.verified) return false;
      if (categoryFilter !== 'all' && !p.categories.includes(categoryFilter)) return false;
      if (zoneFilter !== 'all' && !p.serviceZones.includes(zoneFilter)) return false;
      return true;
    });
  }, [partners, categoryFilter, zoneFilter]);

  const myPendingApplications = useMemo(() => {
    const uid = firebaseUser?.uid || (demoMode ? 'demo-citizen-user' : '');
    if (!uid) return [];
    return partners.filter((p) => p.ownerUid === uid && !p.verified);
  }, [partners, firebaseUser, demoMode]);

  const toggleCategory = (cat: ServiceCategory) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  };

  const toggleZone = (zone: string) => {
    setSelectedZones((prev) =>
      prev.includes(zone) ? prev.filter((item) => item !== zone) : [...prev, zone]
    );
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (applying) return;
    setApplyError(null);
    setApplySuccess(null);

    const parsed = partnerApplicationSchema.safeParse({
      name: orgName,
      organizationType: orgType,
      categories: selectedCategories,
      serviceZones: selectedZones,
      description,
      registrationNumber: registrationNumber || undefined,
      contactEmail: contactEmail || firebaseUser?.email || '',
      contactPhone,
      proposedUpiVpa: proposedUpiVpa.trim(),
      proposedUpiName: proposedUpiName.trim() || undefined,
      notes: notes.trim() || undefined,
    });

    if (!parsed.success) {
      setApplyError(parsed.error.issues[0]?.message || 'Check all required partner application fields.');
      return;
    }

    setApplying(true);
    try {
      const created = await submitPartnerApplication({
        name: parsed.data.name,
        organizationType: parsed.data.organizationType,
        categories: parsed.data.categories,
        serviceZones: parsed.data.serviceZones,
        description: parsed.data.description,
        registrationNumber: parsed.data.registrationNumber,
        contactEmail: parsed.data.contactEmail,
        contactPhone: parsed.data.contactPhone,
        proposedUpiVpa: parsed.data.proposedUpiVpa || undefined,
        proposedUpiName: parsed.data.proposedUpiName,
        notes: parsed.data.notes,
      });
      setApplySuccess(
        `Application submitted for "${created.name}". It remains in Pending Admin Verification until approved by an administrator.`
      );
      setOrgName('');
      setDescription('');
      setRegistrationNumber('');
      setContactPhone('');
      setProposedUpiVpa('');
      setProposedUpiName('');
      setNotes('');
      setShowApplyOpen(false);
    } catch (err) {
      setApplyError(formatUserError(err, 'Could not submit partner application.'));
    } finally {
      setApplying(false);
    }
  };

  if (id && !selectedPartner) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-[#163D2B]">Partner not found</h1>
        <Link
          to="/partners"
          className="inline-flex px-5 py-2.5 rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium"
        >
          Back to Partner Directory
        </Link>
      </div>
    );
  }

  if (selectedPartner) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <Link
          to="/partners"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#55615A] hover:text-[#163D2B]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>All Participating Partners</span>
        </Link>

        <div className="rounded-2xl bg-white border border-[#242D28]/12 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SafeImage
              src={selectedPartner.imageUrl}
              alt={selectedPartner.name}
              aspectClassName="h-full min-h-[240px]"
            />
          </div>
          <div className="lg:col-span-7 p-6 sm:p-8 space-y-5">
            <div className="space-y-1.5">
              <p className="text-xs text-[#55615A]">
                <span>{selectedPartner.organizationType.replace(/_/g, ' ')}</span>
                <span aria-hidden="true"> · </span>
                <span>
                  {__RELOOP_FIXTURES__ && selectedPartner.isDemoData
                    ? 'Fictional Demonstration Record'
                    : selectedPartner.verified
                    ? 'Admin Verified Partner'
                    : 'Pending Admin Verification'}
                </span>
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#163D2B]">
                {selectedPartner.name}
              </h1>
            </div>

            <p className="text-sm text-[#55615A] leading-relaxed">
              {selectedPartner.description}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm border-y border-[#242D28]/10 py-4">
              <div>
                <p className="text-xs text-[#55615A] mb-1">Accepted Services</p>
                <p className="font-medium text-[#163D2B]">
                  {selectedPartner.categories.join(' · ')}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#55615A] mb-1">Jabalpur Service Zones</p>
                <p className="font-medium text-[#163D2B]">
                  {selectedPartner.serviceZones.join(', ')}
                </p>
              </div>
            </div>

            {selectedPartner.indicativePricing.length > 0 && (
              <div className="space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#92785C]">
                  Indicative Rate Card
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="border-b border-[#242D28]/15 text-xs text-[#55615A]">
                        <th className="py-1.5 pr-4 font-medium">Material / Service</th>
                        <th className="py-1.5 pr-4 font-medium">Grade</th>
                        <th className="py-1.5 text-right font-medium">Indicative Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedPartner.indicativePricing.map((rate) => (
                        <tr key={rate.material} className="border-b border-[#242D28]/8">
                          <td className="py-2 pr-4 font-medium text-[#163D2B]">{rate.material}</td>
                          <td className="py-2 pr-4 text-[#55615A]">{rate.grade}</td>
                          <td className="py-2 text-right font-mono tabular-nums text-[#163D2B]">
                            {formatInrFromPaise(rate.ratePaise)} / {rate.unit}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="pt-2">
              {selectedPartner.verified ? (
                <Link
                  to={`/pickup?partnerId=${selectedPartner.id}&category=${selectedPartner.categories[0] || 'recycle'}`}
                  className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium hover:bg-[#287A50]"
                >
                  <span>Book Pickup with this Partner</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              ) : (
                <p className="text-xs text-[#92785C] font-medium">
                  This partner application is pending administrator verification before accepting public pickups.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs uppercase tracking-[0.12em] text-[#92785C] font-medium">
            Jabalpur Recovery & Repair Network
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#163D2B]">
            {local('Participating Partners', 'सहभागी साझेदार')}
          </h1>
          <p className="text-sm text-[#55615A]">
            {__RELOOP_FIXTURES__
              ? 'Demonstration records are clearly labeled below. Live partners appear after administrator verification.'
              : 'Verified recyclers, repair centres, scrap buyers, and NGOs operating across Jabalpur zones.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowApplyOpen((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium hover:bg-[#287A50] transition-colors"
        >
          <Building2 className="w-4 h-4" aria-hidden="true" />
          <span>{showApplyForm ? 'Hide Partner Application' : 'Apply as a Partner Facility'}</span>
        </button>
      </div>

      {applySuccess && (
        <div role="status" className="p-4 rounded-xl bg-[#CDE89A]/40 border border-[#287A50]/30 text-sm text-[#163D2B] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#287A50] shrink-0" aria-hidden="true" />
          <span>{applySuccess}</span>
        </div>
      )}

      {showApplyForm && (
        <section aria-label="Partner onboarding application" className="rounded-2xl bg-white border border-[#242D28]/12 p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-[#163D2B]">
              Partner Facility Onboarding Application
            </h2>
            <p className="text-xs text-[#55615A]">
              Applications enter Pending Admin Verification with private contact isolation. An administrator reviews your facility credentials and confirms merchant UPI details before activating public pickups.
            </p>
          </div>

          {!firebaseUser && !demoMode ? (
            <div className="p-4 rounded-xl bg-[#EFECE1] flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[#163D2B]">
                Sign in with a verified Google account to submit a partner facility application.
              </p>
              <Link to="/login" state={{ returnTo: '/partners' }} className="action-primary">
                Sign in with Google
              </Link>
            </div>
          ) : (
            <form onSubmit={(e) => void handleApplySubmit(e)} className="space-y-4">
              {applyError && (
                <p role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {applyError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1 text-xs font-medium text-[#163D2B]">
                  <span>Organization / Facility Name *</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="e.g. Narmada Eco Recovery Hub"
                    className="w-full rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] px-3 py-2.5 text-sm"
                  />
                </label>

                <label className="block space-y-1 text-xs font-medium text-[#163D2B]">
                  <span>Organization Type *</span>
                  <select
                    value={orgType}
                    onChange={(e) => setOrgType(e.target.value as OrganizationType)}
                    className="w-full rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] px-3 py-2.5 text-sm"
                  >
                    <option value="recycler">Recycler Facility</option>
                    <option value="scrap_dealer">Scrap Buyer / Kabadi</option>
                    <option value="repair_centre">Repair Workshop</option>
                    <option value="ngo">NGO / Community Donation</option>
                    <option value="collector_hub">Collector Dispatch Hub</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1 text-xs font-medium text-[#163D2B]">
                <span>Facility Description & Materials Accepted *</span>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  maxLength={600}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe accepted materials, operating hours, and weighing/processing standards..."
                  className="w-full rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] px-3 py-2.5 text-sm"
                />
              </label>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#163D2B]">Service Categories *</p>
                <div className="flex flex-wrap gap-2">
                  {ALL_CATEGORIES.map((cat) => {
                    const active = selectedCategories.includes(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleCategory(cat.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                          active
                            ? 'bg-[#163D2B] text-[#F7F6EF] border-[#163D2B]'
                            : 'bg-white border-[#242D28]/20 text-[#163D2B]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#163D2B]">Jabalpur Service Zones *</p>
                <div className="flex flex-wrap gap-2">
                  {JABALPUR_LOCALITIES.map((zone) => {
                    const active = selectedZones.includes(zone);
                    return (
                      <button
                        key={zone}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleZone(zone)}
                        className={`px-2.5 py-1 rounded-lg text-xs border ${
                          active
                            ? 'bg-[#CDE89A]/60 border-[#287A50] text-[#163D2B] font-medium'
                            : 'bg-white border-[#242D28]/15 text-[#55615A]'
                        }`}
                      >
                        {zone}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block space-y-1 text-xs font-medium text-[#163D2B]">
                  <span>Private Contact Email *</span>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="operations@facility.org"
                    className="w-full rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] px-3 py-2 text-sm"
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium text-[#163D2B]">
                  <span>Private Contact Phone *</span>
                  <input
                    type="tel"
                    required
                    minLength={7}
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                    className="w-full rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] px-3 py-2 text-sm font-mono"
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium text-[#163D2B]">
                  <span>Registration / GST / Trade ID</span>
                  <input
                    type="text"
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] px-3 py-2 text-sm font-mono"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block space-y-1 text-xs font-medium text-[#163D2B]">
                  <span>Proposed Merchant UPI VPA</span>
                  <input
                    type="text"
                    value={proposedUpiVpa}
                    onChange={(e) => setProposedUpiVpa(e.target.value)}
                    placeholder="facility@okaxis (optional)"
                    className="w-full rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] px-3 py-2 text-sm font-mono"
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium text-[#163D2B]">
                  <span>Proposed UPI Account Name</span>
                  <input
                    type="text"
                    value={proposedUpiName}
                    onChange={(e) => setProposedUpiName(e.target.value)}
                    placeholder="Legal payee name"
                    className="w-full rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] px-3 py-2 text-sm"
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium text-[#163D2B]">
                  <span>Compliance Notes</span>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="E-waste authorization, weighbridge info"
                    className="w-full rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] px-3 py-2 text-sm"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowApplyOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#242D28]/20 text-sm font-medium text-[#163D2B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={applying}
                  className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium hover:bg-[#287A50] disabled:opacity-50"
                >
                  {applying ? 'Submitting Application…' : 'Submit Partner Application'}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {myPendingApplications.length > 0 && (
        <section className="rounded-2xl bg-[#EFECE1] border border-[#242D28]/12 p-5 space-y-3">
          <h2 className="font-display text-lg font-semibold text-[#163D2B] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#92785C]" aria-hidden="true" />
            <span>Your Pending Partner Applications</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {myPendingApplications.map((app) => (
              <div key={app.id} className="p-4 rounded-xl bg-white border border-[#242D28]/10 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm text-[#163D2B]">{app.name}</p>
                  <p className="text-xs text-[#55615A]">
                    {app.organizationType.replace(/_/g, ' ')} · {app.serviceZones.join(', ')}
                  </p>
                </div>
                <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-amber-50 border border-amber-300 text-amber-900">
                  Pending Admin Verification
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-wrap gap-3 items-center bg-white p-4 rounded-2xl border border-[#242D28]/12">
        <label htmlFor="partner-cat" className="sr-only">
          Filter by service category
        </label>
        <select
          id="partner-cat"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as ServiceCategory | 'all')}
          className="rounded-lg border border-[#242D28]/20 bg-white px-3 py-2 text-sm"
        >
          <option value="all">All Service Categories</option>
          <option value="recycle">Recycle</option>
          <option value="e-waste">E-Waste</option>
          <option value="donate">Donate</option>
          <option value="repair">Repair</option>
          <option value="exchange">Exchange</option>
          <option value="sell-scrap">Sell Scrap</option>
        </select>

        <label htmlFor="partner-zone" className="sr-only">
          Filter by Jabalpur zone
        </label>
        <select
          id="partner-zone"
          value={zoneFilter}
          onChange={(e) => setZoneFilter(e.target.value)}
          className="rounded-lg border border-[#242D28]/20 bg-white px-3 py-2 text-sm"
        >
          <option value="all">All Jabalpur Zones</option>
          {JABALPUR_LOCALITIES.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
      </div>

      {verifiedPartners.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white border border-[#242D28]/12 text-center space-y-2">
          <p className="text-sm font-medium text-[#163D2B]">No verified partners match the selected filter.</p>
          <p className="text-xs text-[#55615A]">
            Facilities appear in the public directory once verified by an administrator.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {verifiedPartners.map((partner) => (
            <article
              key={partner.id}
              className="rounded-2xl bg-white border border-[#242D28]/12 overflow-hidden flex flex-col"
            >
              <SafeImage src={partner.imageUrl} alt={partner.name} />
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <p className="text-xs text-[#55615A] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#287A50]" aria-hidden="true" />
                    <span>{__RELOOP_FIXTURES__ && partner.isDemoData ? 'Demo Partner' : local('Verified Partner', 'सत्यापित भागीदार')}</span>
                    <span aria-hidden="true">·</span>
                    <span>{partner.available ? 'Accepting Pickups' : 'Paused'}</span>
                  </p>
                  <h2 className="font-display text-lg font-semibold text-[#163D2B]">
                    {partner.name}
                  </h2>
                  <p className="text-xs text-[#55615A] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{partner.serviceZones.join(', ')}</span>
                  </p>
                  <p className="text-xs text-[#55615A]">
                    Categories: {partner.categories.join(' · ')}
                  </p>
                </div>

                <Link
                  to={`/partners/${partner.id}`}
                  className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-[#EFECE1] text-sm font-medium text-[#163D2B] hover:bg-[#CDE89A]/50"
                >
                  View Rates & Schedule
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

