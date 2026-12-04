import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Settings, ShieldAlert, ShieldCheck, UserPlus } from 'lucide-react';
import { useReLoop } from '../context/ReLoopContext';
import { formatUserError } from '../lib/firebaseErrors';
import { calculateEnvironmentalMetrics } from '../lib/impact';
import { operationalSettingsSchema, staffProvisionSchema } from '../schemas/reloop';

export const AdminPortalPage: React.FC = () => {
  const language = useReLoop().lang;
  const local = (english: string, hindi: string) => (language === 'hi' ? hindi : english);
  const {
    effectiveRole,
    demoMode,
    setDemoPortalRole,
    operationalConfig,
    updateOperationalSettings,
    partners,
    partnerContactsById,
    staffMembers,
    provisionStaffMember,
    listings,
    pickupRequests,
    disputes,
    auditLogs,
    verifyPartnerAdmin,
    moderateListingAdmin,
    resolveDispute,
  } = useReLoop();

  const [resolutionNotes, setResolutionNotes] = useState<Record<string, string>>({});
  const [partnerUpiVpaInputs, setPartnerUpiVpaInputs] = useState<Record<string, string>>({});
  const [partnerUpiNameInputs, setPartnerUpiNameInputs] = useState<Record<string, string>>({});

  const [liveListingsEnabled, setLiveListingsEnabled] = useState(operationalConfig.liveListingsEnabled);
  const [liveCollectionsEnabled, setLiveCollectionsEnabled] = useState(operationalConfig.liveCollectionsEnabled);
  const [externalUpiEnabled, setExternalUpiEnabled] = useState(operationalConfig.externalUpiEnabled);
  const [confirmedUpiPartnerId, setConfirmedUpiPartnerId] = useState(operationalConfig.confirmedUpiPartnerId);
  const [confirmedUpiVpa, setConfirmedUpiVpa] = useState(operationalConfig.confirmedUpiVpa);
  const [confirmedUpiName, setConfirmedUpiName] = useState(operationalConfig.confirmedUpiName);

  useEffect(() => {
    setLiveListingsEnabled(operationalConfig.liveListingsEnabled);
    setLiveCollectionsEnabled(operationalConfig.liveCollectionsEnabled);
    setExternalUpiEnabled(operationalConfig.externalUpiEnabled);
    setConfirmedUpiPartnerId(operationalConfig.confirmedUpiPartnerId);
    setConfirmedUpiVpa(operationalConfig.confirmedUpiVpa);
    setConfirmedUpiName(operationalConfig.confirmedUpiName);
  }, [operationalConfig]);

  const [staffUid, setStaffUid] = useState('');
  const [staffRole, setStaffRole] = useState<'collector' | 'partner'>('collector');
  const [staffPartnerId, setStaffPartnerId] = useState(partners[0]?.id || '');
  const [staffDisplayName, setStaffDisplayName] = useState('');
  const [staffActive, setStaffActive] = useState(true);

  useEffect(() => {
    if (!staffPartnerId && partners[0]?.id) {
      setStaffPartnerId(partners[0].id);
    }
  }, [partners, staffPartnerId]);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (effectiveRole !== 'admin') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 space-y-4">
        <div className="p-8 rounded-2xl bg-white border border-[#242D28]/12 space-y-4">
          <h1 className="font-display text-2xl font-semibold text-[#163D2B]">
            {local('Administrator Console Restricted', 'प्रशासन कार्यक्षेत्र तक सीमित पहुँच')}
          </h1>
          <p className="text-sm text-[#55615A] leading-relaxed">
            Production administrator privileges are provisioned strictly out-of-band via /admins/{'{uid}'} in Cloud Firestore (never via hardcoded personal emails or client self-promotion).
            {__RELOOP_FIXTURES__ && demoMode &&
              ' In Public Demonstration Mode, you can preview the governance workflows using the role switcher below.'}
          </p>
          <div className="flex flex-wrap gap-3">
            {__RELOOP_FIXTURES__ && demoMode && (
              <button
                type="button"
                onClick={() => setDemoPortalRole('admin')}
                className="px-4 py-2.5 rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium"
              >
                Switch to Admin (Demo)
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

  const metrics = calculateEnvironmentalMetrics(pickupRequests);

  const runAdminAction = async (fn: () => Promise<void>, successMessage: string) => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      await fn();
      setFeedback(successMessage);
    } catch (err) {
      setErrorMsg(formatUserError(err, 'Administrator operation could not be completed.'));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveOperationalSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = operationalSettingsSchema.safeParse({
      liveListingsEnabled,
      liveCollectionsEnabled,
      externalUpiEnabled,
      confirmedUpiVpa: confirmedUpiVpa.trim(),
      confirmedUpiName: confirmedUpiName.trim(),
      confirmedUpiPartnerId: confirmedUpiPartnerId.trim(),
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || 'Invalid operational settings.');
      return;
    }
    await runAdminAction(
      () => updateOperationalSettings(parsed.data),
      'Operational feature flags and global UPI destination saved to Firestore.'
    );
  };

  const handleProvisionStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = staffProvisionSchema.safeParse({
      uid: staffUid.trim(),
      role: staffRole,
      partnerId: staffPartnerId.trim(),
      active: staffActive,
      displayName: staffDisplayName.trim() || undefined,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || 'Enter a valid Firebase UID and partner facility.');
      return;
    }
    await runAdminAction(async () => {
      await provisionStaffMember(parsed.data);
      setStaffUid('');
      setStaffDisplayName('');
    }, `Staff credential provisioned for UID ${parsed.data.uid} (${parsed.data.role}).`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#242D28]/10 pb-6">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-[#287A50]">
            Governance & Moderation · Jabalpur Operations
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#163D2B]">
            {local('Administrator Console', 'प्रशासन कार्यक्षेत्र')}
          </h1>
          <p className="text-sm text-[#55615A]">
            Configure live collection flags, verify circular partners and merchant UPI IDs, provision facility staff, resolve disputes, and inspect audit logs.
          </p>
        </div>
        <div className="text-right font-mono text-xs text-[#55615A] tabular-nums">
          Collected: {metrics.totalCollectedKg} kg · Recycled: {metrics.verifiedRecycledKg} kg
        </div>
      </header>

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

      {/* Operational Feature Flags & Global UPI Settings */}
      <section className="rounded-2xl bg-white border border-[#242D28]/12 p-6 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#163D2B] flex items-center gap-2">
          <Settings className="w-5 h-5 text-[#287A50]" aria-hidden="true" />
          <span>Operational Controls & External UPI Activation (/settings/operational)</span>
        </h2>
        <form onSubmit={(e) => void handleSaveOperationalSettings(e)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F7F6EF] border border-[#242D28]/10 text-xs font-medium text-[#163D2B] cursor-pointer">
              <input
                type="checkbox"
                checked={liveListingsEnabled}
                onChange={(e) => setLiveListingsEnabled(e.target.checked)}
              />
              <span>Enable Live Listings</span>
            </label>
            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F7F6EF] border border-[#242D28]/10 text-xs font-medium text-[#163D2B] cursor-pointer">
              <input
                type="checkbox"
                checked={liveCollectionsEnabled}
                onChange={(e) => setLiveCollectionsEnabled(e.target.checked)}
              />
              <span>Enable Live Commercial Collections</span>
            </label>
            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F7F6EF] border border-[#242D28]/10 text-xs font-medium text-[#163D2B] cursor-pointer">
              <input
                type="checkbox"
                checked={externalUpiEnabled}
                onChange={(e) => setExternalUpiEnabled(e.target.checked)}
              />
              <span>Enable Bidirectional External UPI</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block space-y-1 text-xs font-medium text-[#163D2B]">
              <span>Default Confirmed UPI Partner (optional)</span>
              <select
                value={confirmedUpiPartnerId}
                onChange={(e) => setConfirmedUpiPartnerId(e.target.value)}
                className="w-full rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] px-3 py-2 text-xs"
              >
                <option value="">Per-Partner Confirmed UPI (Recommended)</option>
                {partners.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.id})
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-xs font-medium text-[#163D2B]">
              <span>Fallback Confirmed Merchant VPA</span>
              <input
                type="text"
                value={confirmedUpiVpa}
                onChange={(e) => setConfirmedUpiVpa(e.target.value)}
                placeholder="merchant@bank"
                className="w-full rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] px-3 py-2 text-xs font-mono"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium text-[#163D2B]">
              <span>Fallback Merchant Payee Name</span>
              <input
                type="text"
                value={confirmedUpiName}
                onChange={(e) => setConfirmedUpiName(e.target.value)}
                placeholder="Authorized Partner Legal Name"
                className="w-full rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] px-3 py-2 text-xs"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-xs font-medium hover:bg-[#287A50] disabled:opacity-50"
            >
              Save Operational Configuration
            </button>
          </div>
        </form>
      </section>

      {/* Partner Verification & Merchant UPI Confirmation */}
      <section className="rounded-2xl bg-white border border-[#242D28]/12 p-6 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#163D2B]">
          {local('Partner Directory Verification & Merchant UPI', 'भागीदारों का सत्यापन')}
        </h2>
        <div className="divide-y divide-[#242D28]/10">
          {partners.map((p) => {
            const contact = partnerContactsById[p.id];
            const vpaVal = partnerUpiVpaInputs[p.id] ?? p.confirmedUpiVpa ?? contact?.proposedUpiVpa ?? '';
            const nameVal = partnerUpiNameInputs[p.id] ?? p.confirmedUpiName ?? contact?.proposedUpiName ?? p.name;

            return (
              <div key={p.id} className="py-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="font-medium text-[#163D2B]">
                      {p.name}{' '}
                      <span className="font-mono text-xs text-[#55615A]">({p.id})</span>
                    </p>
                    <p className="text-xs text-[#55615A]">
                      {p.organizationType.replace(/_/g, ' ')} · {p.serviceZones.join(', ')} · Owner UID: <span className="font-mono">{p.ownerUid}</span>
                    </p>
                    {contact && (
                      <p className="text-xs text-[#55615A]">
                        Private Contact: {contact.contactEmail} · {contact.contactPhone}
                        {contact.registrationNumber ? ` · Reg: ${contact.registrationNumber}` : ''}
                        {contact.proposedUpiVpa ? ` · Proposed UPI: ${contact.proposedUpiVpa}` : ''}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void runAdminAction(
                        () =>
                          verifyPartnerAdmin(p.id, !p.verified, {
                            confirmedUpiVpa: vpaVal.trim() || undefined,
                            confirmedUpiName: nameVal.trim() || undefined,
                            provisionOwnerStaff: !p.verified,
                          }),
                        `Partner ${p.name} verification set to ${!p.verified}.`
                      )
                    }
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-medium border ${
                      p.verified
                        ? 'bg-[#CDE89A]/40 border-[#287A50]/40 text-[#163D2B]'
                        : 'bg-amber-50 border-amber-300 text-amber-900'
                    }`}
                  >
                    {p.verified ? (
                      <>
                        <ShieldCheck className="w-4 h-4 text-[#287A50]" aria-hidden="true" />
                        <span>Verified (Suspend)</span>
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="w-4 h-4 text-amber-700" aria-hidden="true" />
                        <span>Verify & Activate Partner Staff</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={vpaVal}
                    onChange={(e) => setPartnerUpiVpaInputs((prev) => ({ ...prev, [p.id]: e.target.value }))}
                    placeholder="Confirmed Merchant VPA (partner@bank)"
                    aria-label={`Confirmed UPI VPA for ${p.name}`}
                    className="rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] px-2.5 py-1.5 text-xs font-mono"
                  />
                  <input
                    type="text"
                    value={nameVal}
                    onChange={(e) => setPartnerUpiNameInputs((prev) => ({ ...prev, [p.id]: e.target.value }))}
                    placeholder="Confirmed Merchant Account Name"
                    aria-label={`Confirmed UPI name for ${p.name}`}
                    className="rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void runAdminAction(
                        () =>
                          verifyPartnerAdmin(p.id, p.verified, {
                            confirmedUpiVpa: vpaVal.trim(),
                            confirmedUpiName: nameVal.trim(),
                            provisionOwnerStaff: false,
                          }),
                        `Confirmed UPI updated for ${p.name}.`
                      )
                    }
                    className="px-3 py-1.5 rounded-lg border border-[#242D28]/20 text-xs font-medium text-[#163D2B] hover:bg-[#EFECE1]"
                  >
                    Save Confirmed Partner UPI
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Staff Role Provisioning (/staff/{uid}) */}
      <section className="rounded-2xl bg-white border border-[#242D28]/12 p-6 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#163D2B] flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-[#287A50]" aria-hidden="true" />
          <span>Authorized Partner & Collector Staff (/staff)</span>
        </h2>
        <form onSubmit={(e) => void handleProvisionStaff(e)} className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
          <label className="block space-y-1 text-xs font-medium text-[#163D2B]">
            <span>Firebase UID *</span>
            <input
              type="text"
              required
              value={staffUid}
              onChange={(e) => setStaffUid(e.target.value)}
              placeholder="Google auth UID"
              className="w-full rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] px-2.5 py-2 text-xs font-mono"
            />
          </label>
          <label className="block space-y-1 text-xs font-medium text-[#163D2B]">
            <span>Role *</span>
            <select
              value={staffRole}
              onChange={(e) => setStaffRole(e.target.value as 'collector' | 'partner')}
              className="w-full rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] px-2.5 py-2 text-xs"
            >
              <option value="collector">Collector (Field Agent)</option>
              <option value="partner">Partner Facility Manager</option>
            </select>
          </label>
          <label className="block space-y-1 text-xs font-medium text-[#163D2B]">
            <span>Assigned Partner Facility *</span>
            <select
              value={staffPartnerId}
              onChange={(e) => setStaffPartnerId(e.target.value)}
              className="w-full rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] px-2.5 py-2 text-xs"
            >
              {partners.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1 text-xs font-medium text-[#163D2B]">
            <span>Display Name</span>
            <input
              type="text"
              value={staffDisplayName}
              onChange={(e) => setStaffDisplayName(e.target.value)}
              placeholder="Agent name"
              className="w-full rounded-lg border border-[#242D28]/20 bg-[#F7F6EF] px-2.5 py-2 text-xs"
            />
          </label>
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs text-[#163D2B]">
              <input
                type="checkbox"
                checked={staffActive}
                onChange={(e) => setStaffActive(e.target.checked)}
              />
              <span>Active</span>
            </label>
            <button
              type="submit"
              disabled={busy}
              className="flex-1 px-3 py-2 min-h-[40px] rounded-lg bg-[#163D2B] text-[#F7F6EF] text-xs font-medium hover:bg-[#287A50]"
            >
              Provision
            </button>
          </div>
        </form>

        {staffMembers.length > 0 && (
          <div className="divide-y divide-[#242D28]/10 pt-2">
            {staffMembers.map((member) => (
              <div key={member.uid} className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-semibold text-[#163D2B]">{member.displayName || member.uid}</span>
                  <span className="mx-2 text-[#55615A]">·</span>
                  <span className="font-mono text-[#55615A]">{member.uid}</span>
                  <span className="mx-2 text-[#55615A]">·</span>
                  <span className="text-[#287A50] font-medium">{member.role}</span>
                  <span className="mx-2 text-[#55615A]">·</span>
                  <span className="text-[#55615A]">Partner: {member.partnerId}</span>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void runAdminAction(
                      () =>
                        provisionStaffMember({
                          uid: member.uid,
                          role: member.role,
                          partnerId: member.partnerId,
                          displayName: member.displayName,
                          active: !member.active,
                        }),
                      `Staff access ${!member.active ? 'activated' : 'revoked'} for ${member.uid}.`
                    )
                  }
                  className="px-3 py-1 rounded-lg border border-[#242D28]/20 font-medium text-[#163D2B] hover:bg-[#EFECE1]"
                >
                  {member.active ? 'Active (Revoke)' : 'Inactive (Activate)'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Open Disputes */}
      <section className="rounded-2xl bg-white border border-[#242D28]/12 p-6 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#163D2B]">
          Disputes & Escalations ({disputes.length})
        </h2>
        {disputes.length === 0 ? (
          <p className="text-sm text-[#55615A]">No open disputes recorded in this session.</p>
        ) : (
          <div className="space-y-3">
            {disputes.map((d) => (
              <div
                key={d.id}
                className="p-4 rounded-xl bg-[#F7F6EF] border border-[#242D28]/10 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#163D2B]">
                    Request {d.requestId} · {d.reasonCode.replace(/_/g, ' ')}
                  </span>
                  <span className="font-mono text-[#55615A]">{d.status}</span>
                </div>
                <p className="text-sm text-[#55615A]">{d.description}</p>
                {d.status === 'open' && (
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={resolutionNotes[d.id] || ''}
                      onChange={(e) =>
                        setResolutionNotes((prev) => ({ ...prev, [d.id]: e.target.value }))
                      }
                      placeholder="Resolution summary..."
                      className="flex-1 min-w-[200px] rounded-lg border border-[#242D28]/20 bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void runAdminAction(
                          () =>
                            resolveDispute(
                              d.id,
                              resolutionNotes[d.id] || 'Resolved by administrator review.',
                              'resolved'
                            ),
                          `Dispute ${d.id} resolved.`
                        )
                      }
                      className="px-3.5 py-2 rounded-lg bg-[#287A50] text-white text-xs font-medium"
                    >
                      Mark Resolved
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Listing Moderation */}
      <section className="rounded-2xl bg-white border border-[#242D28]/12 p-6 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#163D2B]">
          Marketplace Moderation
        </h2>
        <div className="divide-y divide-[#242D28]/10">
          {listings.slice(0, 8).map((l) => (
            <div key={l.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[#163D2B]">{l.title}</p>
                <p className="text-xs text-[#55615A]">
                  {l.serviceCategory} · {l.generalLocality} · Status: {l.status}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void runAdminAction(
                      () =>
                        moderateListingAdmin(
                          l.id,
                          l.status === 'active' ? 'flagged' : 'active'
                        ),
                      `Listing "${l.title}" status updated to ${l.status === 'active' ? 'flagged' : 'active'}.`
                    )
                  }
                  className="px-3 py-1.5 rounded-lg border border-[#242D28]/20 text-xs font-medium text-[#163D2B] hover:bg-[#EFECE1]"
                >
                  {l.status === 'active' ? 'Flag Listing' : 'Restore Active'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Immutable Audit Log */}
      <section className="rounded-2xl bg-white border border-[#242D28]/12 p-6 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#163D2B]">
          Audit Trail ({auditLogs.length})
        </h2>
        <div className="space-y-2 text-xs">
          {auditLogs.map((log) => (
            <div
              key={log.id}
              className="p-3 rounded-xl bg-[#F7F6EF] border border-[#242D28]/10 flex flex-wrap items-center justify-between gap-2"
            >
              <div>
                <span className="font-mono font-semibold text-[#163D2B]">{log.action}</span>
                <span className="mx-2 text-[#55615A]">·</span>
                <span className="text-[#55615A]">{log.summary}</span>
              </div>
              <span className="font-mono text-[#55615A] tabular-nums">
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

