import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, LogIn, LogOut, MapPin, Shield, Trash2, Wallet } from 'lucide-react';
import { useReLoop } from '../context/ReLoopContext';
import { isFirebaseConfigured } from '../lib/firebaseConfig';
import { formatUserError } from '../lib/firebaseErrors';
import { isValidUpiId, maskUpiId } from '../lib/payments';

interface ProfileAndSettingsPageProps {
  section?: 'profile' | 'addresses' | 'payouts' | 'login';
}

export const ProfileAndSettingsPage: React.FC<ProfileAndSettingsPageProps> = ({
  section = 'profile',
}) => {
  const language = useReLoop().lang;
  const local = (english: string, hindi: string) => language === 'hi' ? hindi : english;
  const {
    firebaseUser,
    authLoading,
    authError,
    signIn,
    signOut,
    deleteAccount,
    demoMode,
    effectiveRole,
    userProfile,
    privateProfile,
    savedAddresses,
    saveAddress,
    deleteAddress,
    savePayoutProfile,
    removePayoutUpi,
    t,
  } = useReLoop();

  const route = useLocation();
  const navigate = useNavigate();
  const returnTo: unknown = route.state?.returnTo;
  useEffect(() => {
    if (section === 'login' && firebaseUser && !authLoading && typeof returnTo === 'string' && /^\/(?![\/\\])/.test(returnTo)) {
      navigate(returnTo, { replace: true });
    }
  }, [authLoading, firebaseUser, navigate, returnTo, section]);

  const [upiInput, setUpiInput] = useState(privateProfile?.upiId || '');
  const [holderName, setHolderName] = useState(privateProfile?.accountHolderName || '');
  const [prefMethod, setPrefMethod] = useState<'upi' | 'cash_on_pickup'>(
    privateProfile?.preferredPayoutMethod || 'upi'
  );
  const [payoutBusy, setPayoutBusy] = useState(false);
  useEffect(() => {
    setUpiInput(privateProfile?.upiId || '');
    setHolderName(privateProfile?.accountHolderName || '');
    setPrefMethod(privateProfile?.preferredPayoutMethod || 'upi');
  }, [privateProfile]);
  const [payoutFeedback, setPayoutFeedback] = useState<string | null>(null);
  const [payoutError, setPayoutError] = useState<string | null>(null);

  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrLocality, setAddrLocality] = useState('Napier Town');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrLandmark, setAddrLandmark] = useState('');
  const [addrFeedback, setAddrFeedback] = useState<string | null>(null);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);

  const handleSavePayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (payoutBusy || !firebaseUser) return;
    setPayoutError(null);
    setPayoutFeedback(null);
    if (prefMethod === 'upi' && !isValidUpiId(upiInput)) {
      setPayoutError('Please enter a valid UPI ID (example: citizen@okicici).');
      return;
    }
    setPayoutBusy(true);
    try {
      await savePayoutProfile({
        upiId: upiInput.trim(),
        accountHolderName: holderName.trim() || userProfile?.displayName || 'Citizen',
        preferredPayoutMethod: prefMethod,
      });
      setPayoutFeedback(
        'Payout preference saved privately. Note: This records your preference only and does not verify bank ownership.'
      );
    } catch (err) {
      setPayoutError(formatUserError(err, 'Unable to save payout settings.'));
    } finally {
      setPayoutBusy(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrStreet.trim()) return;
    await saveAddress({
      label: addrLabel.trim() || 'Home',
      city: 'Jabalpur',
      locality: addrLocality.trim() || 'Jabalpur',
      street: addrStreet.trim(),
      landmark: addrLandmark.trim() || undefined,
      isDefault: savedAddresses.length === 0,
    });
    setAddrStreet('');
    setAddrLandmark('');
    setAddrFeedback('Saved address added to your private profile.');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#242D28]/10 pb-6">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-[#287A50]">
            {local("Account & Privacy Controls", "खाता और गोपनीयता")}
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#163D2B]">
            {section === 'payouts'
              ? t.payments.payoutTitle
              : section === 'addresses'
              ? local("Saved Pickup Addresses", "सहेजे गए पिकअप पते")
              : section === 'login'
              ? local("Sign In to ReLoop", "ReLoop में साइन इन करें")
              : local("Citizen Profile & Settings", "प्रोफ़ाइल और सेटिंग्स")}
          </h1>
        </div>

        <nav aria-label="Settings sections" className="flex flex-wrap gap-2 text-xs font-medium">
          <Link
            to="/profile"
            className={`px-3 py-2 rounded-lg border ${
              section === 'profile'
                ? 'bg-[#163D2B] text-[#F7F6EF] border-[#163D2B]'
                : 'bg-white border-[#242D28]/15 text-[#163D2B]'
            }`}
          >
            Profile
          </Link>
          <Link
            to="/settings/addresses"
            className={`px-3 py-2 rounded-lg border ${
              section === 'addresses'
                ? 'bg-[#163D2B] text-[#F7F6EF] border-[#163D2B]'
                : 'bg-white border-[#242D28]/15 text-[#163D2B]'
            }`}
          >
            {local("Addresses", "पते")}
          </Link>
          <Link
            to="/settings/payouts"
            className={`px-3 py-2 rounded-lg border ${
              section === 'payouts'
                ? 'bg-[#163D2B] text-[#F7F6EF] border-[#163D2B]'
                : 'bg-white border-[#242D28]/15 text-[#163D2B]'
            }`}
          >
            {local("UPI Payouts", "UPI भुगतान प्राप्ति")}
          </Link>
        </nav>
      </header>

      {/* Firebase Google Authentication Card */}
      <section className="rounded-2xl bg-white border border-[#242D28]/12 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-[#163D2B]">
              {firebaseUser ? firebaseUser.displayName || 'Signed-in Citizen' : local("Your ReLoop account", "आपका ReLoop खाता")}
            </h2>
            <p className="text-sm text-[#55615A]">
              {firebaseUser
                ? `Signed in via Google (${firebaseUser.email || firebaseUser.uid}) · Authoritative role: ${effectiveRole}`
                : isFirebaseConfigured ? 'Sign in to manage listings, pickup addresses, and bookings.' : 'Google sign-in is currently unavailable.'}
            </p>
          </div>

          {firebaseUser ? (
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#242D28]/20 text-sm font-medium text-[#163D2B] hover:bg-[#EFECE1]"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>{t.nav.signOut}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={authLoading || !isFirebaseConfigured}
              onClick={() => void signIn().catch(() => undefined)}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium hover:bg-[#287A50] transition-colors"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>{local("Continue with Google", "Google से जारी रखें")}</span>
            </button>
          )}
        </div>

        {authError && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
            <p className="font-semibold">
              Sign-in Notice ({authError.code}): {authError.message}
            </p>
            <p className="text-[#55615A]">
              Note: If testing on a newly deployed preview or Vercel URL, add the exact hostname under Firebase Console → Authentication → Settings → Authorized Domains.
            </p>
          </div>
        )}
      </section>

      {/* Citizen UPI Payout Settings (/settings/payouts or /profile) */}
      {(section === 'payouts' || section === 'profile') && (
        <section className="rounded-2xl bg-white border border-[#242D28]/12 p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-semibold text-[#163D2B] inline-flex items-center gap-2">
                <Wallet className="w-5 h-5 text-[#287A50]" aria-hidden="true" />
                <span>{t.payments.payoutTitle}</span>
              </h2>
              <p className="text-xs text-[#55615A] max-w-2xl leading-relaxed">
                {t.payments.payoutDisclaimer}
              </p>
            </div>
            {privateProfile?.maskedUpiId && (
              <span className="font-mono text-xs bg-[#EFECE1] px-2.5 py-1 rounded-md text-[#163D2B]">
                Linked: {privateProfile.maskedUpiId}
              </span>
            )}
          </div>

          {!firebaseUser && <p className="text-sm text-charcoal-muted">Sign in to manage private payout details.</p>}
          {firebaseUser && <form onSubmit={(e) => void handleSavePayout(e)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5 text-xs font-medium text-[#163D2B]">
                <span>{local("Preferred Scrap Payout Method", "कबाड़ भुगतान पाने की पसंद")}</span>
                <select
                  value={prefMethod}
                  onChange={(e) => setPrefMethod(e.target.value as 'upi' | 'cash_on_pickup')}
                  className="w-full rounded-xl border border-[#242D28]/20 bg-[#F7F6EF] px-3 py-2.5 text-sm"
                >
                  <option value="upi">UPI (Private Payout Preference)</option>
                  <option value="cash_on_pickup">Cash on Pickup</option>
                </select>
              </label>

              <label className="block space-y-1.5 text-xs font-medium text-[#163D2B]">
                <span>{local("Account Holder Name", "खाताधारक का नाम")}</span>
                <input
                  type="text"
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value)}
                  placeholder="Name registered with UPI"
                  className="w-full rounded-xl border border-[#242D28]/20 bg-[#F7F6EF] px-3 py-2.5 text-sm"
                />
              </label>
            </div>

            {prefMethod === 'upi' && (
              <label className="block space-y-1.5 text-xs font-medium text-[#163D2B]">
                <span>{local("Private UPI ID", "निजी UPI आईडी")}</span>
                <input
                  type="text"
                  value={upiInput}
                  onChange={(e) => setUpiInput(e.target.value)}
                  placeholder="name@bank"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={100}
                  className="w-full rounded-xl border border-[#242D28]/20 bg-[#F7F6EF] px-3 py-2.5 text-sm font-mono"
                />
                {upiInput && isValidUpiId(upiInput) && (
                  <span className="text-xs text-[#287A50] block">
                    Masked display preview: {maskUpiId(upiInput)}
                  </span>
                )}
              </label>
            )}

            {payoutError && (
              <p className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {payoutError}
              </p>
            )}
            {payoutFeedback && (
              <p className="p-3 rounded-lg bg-[#CDE89A]/40 text-xs text-[#163D2B] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#287A50] shrink-0" aria-hidden="true" />
                <span>{payoutFeedback}</span>
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={payoutBusy}
                className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium hover:bg-[#287A50] transition-colors"
              >
                {local("Save Payout Preference", "भुगतान की पसंद सहेजें")}
              </button>
              {privateProfile?.upiId && (
                <button
                  type="button"
                  onClick={() => {
                    void removePayoutUpi().then(() => {
                      setUpiInput('');
                      setPayoutFeedback('Linked UPI ID removed from private profile.');
                    }).catch((error: unknown) => setPayoutError(formatUserError(error, 'Unable to remove UPI ID.')));
                  }}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl border border-red-300 text-red-700 text-sm font-medium hover:bg-red-50"
                >
                  {local("Remove Saved UPI ID", "सहेजी गई UPI आईडी हटाएँ")}
                </button>
              )}
            </div>
          </form>}
        </section>
      )}

      {/* Saved Addresses (/settings/addresses or /profile) */}
      {(section === 'addresses' || section === 'profile') && (
        <section className="rounded-2xl bg-white border border-[#242D28]/12 p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-[#163D2B] inline-flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#287A50]" aria-hidden="true" />
              <span>Private Jabalpur Pickup Addresses</span>
            </h2>
            <p className="text-xs text-[#55615A]">
              Exact street details stay private to your account and assigned collection requests.
            </p>
          </div>

          {savedAddresses.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {savedAddresses.map((addr) => (
                <div
                  key={addr.id}
                  className="p-4 rounded-xl bg-[#F7F6EF] border border-[#242D28]/10 flex items-start justify-between gap-3"
                >
                  <div className="text-sm space-y-0.5">
                    <p className="font-semibold text-[#163D2B]">
                      {addr.label} · {addr.locality}
                    </p>
                    <p className="text-xs text-[#55615A]">
                      {addr.street}
                      {addr.landmark ? ` (Near ${addr.landmark})` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteAddress(addr.id)}
                    aria-label={`Delete ${addr.label}`}
                    className="p-2 text-red-700 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {!firebaseUser && <p className="text-sm text-charcoal-muted">Sign in to manage pickup addresses.</p>}
          {firebaseUser && <form onSubmit={(e) => void handleAddAddress(e).catch(() => setAddrFeedback('Could not save this address.'))} className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <input
              type="text"
              value={addrLabel}
              onChange={(e) => setAddrLabel(e.target.value)}
              placeholder="Label (Home, Office)"
              className="rounded-xl border border-[#242D28]/20 bg-[#F7F6EF] px-3 py-2.5 text-sm"
            />
            <input
              type="text"
              value={addrLocality}
              onChange={(e) => setAddrLocality(e.target.value)}
              placeholder="Locality (e.g. Napier Town)"
              className="rounded-xl border border-[#242D28]/20 bg-[#F7F6EF] px-3 py-2.5 text-sm"
            />
            <input
              type="text"
              value={addrStreet}
              onChange={(e) => setAddrStreet(e.target.value)}
              placeholder="House / Street Address *"
              required
              className="rounded-xl border border-[#242D28]/20 bg-[#F7F6EF] px-3 py-2.5 text-sm"
            />
            <input
              type="text"
              value={addrLandmark}
              onChange={(e) => setAddrLandmark(e.target.value)}
              placeholder="Landmark (optional)"
              className="sm:col-span-2 rounded-xl border border-[#242D28]/20 bg-[#F7F6EF] px-3 py-2.5 text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium hover:bg-[#287A50]"
            >
              {local("Add Saved Address", "पता सहेजें")}
            </button>
          </form>}
          {addrFeedback && <p className="text-xs text-[#287A50]">{addrFeedback}</p>}
        </section>
      )}

      {/* Privacy & Self-Service Account Deletion */}
      <section className="rounded-2xl bg-white border border-[#242D28]/12 p-6 space-y-4">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-[#287A50] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-[#163D2B]">
              {local("Data Controls & Account Deletion", "डेटा नियंत्रण और खाता हटाना")}
            </h2>
            <p className="text-xs text-[#55615A] leading-relaxed">
              Images uploaded to ReLoop have EXIF/GPS metadata stripped in-browser before transfer. When signed in, you can permanently delete your profile, private UPI preferences, and saved addresses below.
            </p>
          </div>
        </div>

        {!demoMode && firebaseUser && (
          <div className="pt-2 space-y-3">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="px-4 py-2 rounded-xl border border-red-300 text-red-700 text-xs font-medium hover:bg-red-50"
              >
                Delete My Account & Private Profile
              </button>
            ) : (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 space-y-3">
                <p className="text-xs text-red-900 font-medium inline-flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                  This permanently deletes your profile, private payout details, and saved addresses.
                </p>
                {deleteErr && <p className="text-xs text-red-800">{deleteErr}</p>}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void deleteAccount().catch((e) =>
                        setDeleteErr(formatUserError(e, 'Re-authenticate recently before deleting.'))
                      );
                    }}
                    className="px-4 py-2 rounded-lg bg-red-700 text-white text-xs font-medium"
                  >
                    Confirm Permanent Deletion
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-4 py-2 rounded-lg border border-[#242D28]/20 bg-white text-xs font-medium"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
