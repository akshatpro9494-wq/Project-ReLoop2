import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Lock } from 'lucide-react';
import { useReLoop } from '../context/ReLoopContext';
import { CameraImageUploader, type UploadedPhotoItem } from '../features/camera/CameraImageUploader';
import { LocationPicker, type LocationValue } from '../features/location/LocationPicker';
import { OptionalAiAssistPanel } from '../features/ai/OptionalAiAssistPanel';
import { formatUserError } from '../lib/firebaseErrors';
import { JABALPUR_LOCALITIES } from '../lib/jabalpur';
import { deleteLocalDraft, getLocalDraft, saveLocalDraft } from '../lib/drafts';
import { calculateIndicativePricePaise, formatInrFromPaise, PICKUP_TIME_SLOTS, pickupDateInJabalpur } from '../lib/lifecycle';
import { pickupRequestInputSchema, serviceCategorySchema } from '../schemas/reloop';
import type { PaymentMethod, ServiceCategory } from '../types/domain';

const PICKUP_DRAFT_ID = 'draft_pickup_booking';
export const PickupSchedulePage: React.FC = () => {
  const language = useReLoop().lang;
  const local = (english: string, hindi: string) => language === 'hi' ? hindi : english;
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const route = useLocation();
  const { partners, createPickupRequest, privateProfile, t, demoMode, operationalConfig, authLoading } = useReLoop();

  const initialCat = serviceCategorySchema.safeParse(searchParams.get('category')).data ?? 'recycle';
  const initialPartnerId = searchParams.get('partnerId') || '';
  const initialTitle = searchParams.get('title') || '';
  const initialMaterial = searchParams.get('material') || 'Mixed Paper & Newspapers';
  const initialWeight = Number(searchParams.get('weight') || 5);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [photosOpened, setPhotosOpened] = useState(false);
  const inFlight = useRef(false);
  const [serviceCategory, setServiceCategory] = useState<ServiceCategory>(initialCat);
  const [materialCategory, setMaterialCategory] = useState(initialMaterial);
  const [itemTitle, setItemTitle] = useState(initialTitle);
  const [itemDescription, setItemDescription] = useState('');
  const [estimatedWeightKg, setEstimatedWeightKg] = useState<number>(
    Number.isFinite(initialWeight) && initialWeight > 0 ? initialWeight : 5
  );
  const [unitCount, setUnitCount] = useState<string>('');
  const [batterySafetyConfirmed, setBatterySafetyConfirmed] = useState(false);

  const [photos, setPhotos] = useState<UploadedPhotoItem[]>([]);
  const photoRef = useRef(photos);
  photoRef.current = photos;
  const retainDemoPhotos = useRef(false);
  useEffect(() => () => {
    if (retainDemoPhotos.current) return;
    for (const photo of photoRef.current) {
      if (photo.previewUrl.startsWith('blob:')) URL.revokeObjectURL(photo.previewUrl);
    }
  }, []);

  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `idem_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  );

  const entityId = `req_${idempotencyKey}`;

  const [location, setLocation] = useState<LocationValue>({
    city: 'Jabalpur',
    locality: JABALPUR_LOCALITIES[0],
    street: '',
    building: '',
    landmark: '',
    instructions: '',
    sourceMode: 'manual',
  });

  const matchingPartners = useMemo(() => {
    const filtered = partners.filter(
      (p) => p.active && p.available && p.categories.includes(serviceCategory)
    );
    return filtered;
  }, [partners, serviceCategory]);

  const [partnerId, setPartnerId] = useState<string>(
    initialPartnerId || matchingPartners[0]?.id || ''
  );

  useEffect(() => {
    if (!matchingPartners.some((p) => p.id === partnerId)) {
      setPartnerId(matchingPartners[0]?.id || '');
    }
  }, [matchingPartners, partnerId]);

  const selectedPartner = matchingPartners.find((p) => p.id === partnerId) || matchingPartners[0];

  const [slotDate, setSlotDate] = useState(() => {
    const d = new Date(Date.now() + 86400_000);
    return pickupDateInJabalpur(d);
  });
  const [slotWindow, setSlotWindow] = useState<string>(PICKUP_TIME_SLOTS[0]);

  const paymentDirection =
    serviceCategory === 'sell-scrap'
      ? 'partner_pays'
      : serviceCategory === 'repair'
      ? 'citizen_pays'
      : 'none';

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    paymentDirection === 'none'
      ? 'none'
      : privateProfile?.preferredPayoutMethod === 'cash_on_pickup'
      ? 'cash_on_pickup'
      : 'upi'
  );

  useEffect(() => {
    if (paymentDirection === 'none') {
      setPaymentMethod('none');
    } else if (paymentMethod === 'none') {
      setPaymentMethod('upi');
    }
  }, [paymentDirection, paymentMethod]);

  const indicativePricePaise = useMemo(() => {
    if (paymentDirection === 'none') return 0;
    const rate =
      selectedPartner?.indicativePricing?.find((r) =>
        r.material.toLowerCase().includes(materialCategory.toLowerCase())
      ) || selectedPartner?.indicativePricing?.[0];
    if (!rate) return 0;
    if (rate.unit === 'unit') return rate.ratePaise;
    return calculateIndicativePricePaise(estimatedWeightKg, rate.ratePaise);
  }, [estimatedWeightKg, materialCategory, paymentDirection, selectedPartner]);

  const [draftRestored, setDraftRestored] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void getLocalDraft(PICKUP_DRAFT_ID).then((draft) => {
      if (!draft?.payload) return;
      const p = draft.payload;
      if (searchParams.size) return;
      const category = serviceCategorySchema.safeParse(p.serviceCategory);
      if (category.success) setServiceCategory(category.data);
      if (typeof p.materialCategory === 'string') setMaterialCategory(p.materialCategory);
      if (typeof p.estimatedWeightKg === 'number') setEstimatedWeightKg(p.estimatedWeightKg);
      if (typeof p.itemTitle === 'string' && p.itemTitle) {
        setItemTitle(p.itemTitle);
        setDraftRestored(true);
      }
      if (typeof p.itemDescription === 'string' && p.itemDescription) {
        setItemDescription(p.itemDescription);
      }
    });
  }, [searchParams]);

  useEffect(() => {
    if ((!itemTitle && !itemDescription) || submitting) return;
    const timer = setTimeout(() => {
      void saveLocalDraft({
        id: PICKUP_DRAFT_ID,
        kind: 'pickup',
        payload: {
          serviceCategory,
          materialCategory,
          itemTitle,
          itemDescription,
          estimatedWeightKg,
        },
        syncState: 'saved_locally',
        updatedAt: new Date().toISOString(),
      }).catch(() => undefined);
    }, 500);
    return () => clearTimeout(timer);
  }, [serviceCategory, materialCategory, itemTitle, itemDescription, estimatedWeightKg, submitting]);

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step !== 4 || inFlight.current || authLoading) return;
    setError(null);

    if (photos.some((p) => ['processing', 'uploading', 'failed'].includes(p.status))) {
      setError('Wait for image uploads to finish or remove failed photos before confirming.');
      return;
    }

    const photoUrls = photos
      .filter((p) => p.status === 'uploaded' || p.status === 'demo_local')
      .map((p) => p.storagePath ?? p.downloadUrl);

    const parsedUnitCount = unitCount.trim() ? Math.round(Number(unitCount)) : undefined;
    const parsed = pickupRequestInputSchema.safeParse({
      serviceCategory,
      materialCategory,
      itemTitle,
      itemDescription: itemDescription || undefined,
      estimatedWeightKg,
      ...(parsedUnitCount !== undefined ? { unitCount: parsedUnitCount } : {}),
      indicativePricePaise,
      partnerId: selectedPartner?.id || '',
      slotDate,
      slotWindow,
      paymentDirection,
      paymentMethod,
      photoUrls,
      location: {
        city: location.city,
        locality: location.locality,
        street: location.street,
        building: location.building || undefined,
        landmark: location.landmark || undefined,
        instructions: location.instructions || undefined,
        lat: location.lat,
        lng: location.lng,
        accuracyMeters: location.accuracyMeters,
        sourceMode: location.sourceMode,
      },
      idempotencyKey,
      batterySafetyConfirmed,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Review required fields before booking.');
      return;
    }

    inFlight.current = true;
    setSubmitting(true);
    try {
      const created = await createPickupRequest(parsed.data);
      retainDemoPhotos.current = created.isDemoData;
      await deleteLocalDraft(PICKUP_DRAFT_ID);
      navigate(`/orders/${created.id}`);
    } catch (err) {
      setError(formatUserError(err, 'Unable to register pickup request.'));
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.12em] text-[#92785C] font-medium">
          {__RELOOP_FIXTURES__ && demoMode ? 'Demonstration Pickup Workflow' : 'Live Collection Scheduling'}
        </p>
        <h1 className="font-display text-3xl font-semibold text-[#163D2B]">
          {local("Schedule a Pickup", "पिकअप तय करें")}
        </h1>
        <p className="text-sm text-[#55615A]">
          Complete the four steps below. Your request is registered only after confirmation.
        </p>
        {draftRestored && (
          <p className="text-xs text-[#92785C] bg-[#EFECE1] px-3 py-2 rounded-lg">
            Recovered unsaved pickup draft from IndexedDB.
          </p>
        )}
      </div>

      {/* Step Indicator */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { num: 1 as const, label: '1. Item & Safety' },
          { num: 2 as const, label: '2. Photos' },
          { num: 3 as const, label: '3. Location' },
          { num: 4 as const, label: '4. Partner & Pay' },
        ].map((item) => (
          <button
            key={item.num}
            type="button"
            aria-current={step === item.num ? 'step' : undefined}
            disabled={item.num > step || submitting}
            onClick={() => { setError(null); setStep(item.num); }}
            className={`px-3 py-2.5 min-h-[44px] rounded-xl text-xs font-medium text-left transition-colors ${
              step === item.num
                ? 'bg-[#163D2B] text-[#F7F6EF]'
                : step > item.num
                ? 'bg-[#CDE89A]/50 text-[#163D2B]'
                : 'bg-[#EFECE1] text-[#55615A]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <form
        onSubmit={handleConfirmBooking}
        className="rounded-2xl bg-white border border-[#242D28]/12 p-6 sm:p-8 space-y-6"
      >
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {step === 1 && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pk-cat" className="block text-xs font-medium text-[#242D28] mb-1">
                  {local("Service Category", "सेवा श्रेणी")}
                </label>
                <select
                  id="pk-cat"
                  value={serviceCategory}
                  onChange={(e) => setServiceCategory(e.target.value as ServiceCategory)}
                  className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3 py-2.5 text-sm"
                >
                  <option value="recycle">Recycle</option>
                  <option value="e-waste">E-Waste</option>
                  <option value="donate">Donate</option>
                  <option value="repair">Repair</option>
                  <option value="exchange">Exchange</option>
                  <option value="sell-scrap">Sell Scrap</option>
                </select>
              </div>

              <div>
                <label htmlFor="pk-mat" className="block text-xs font-medium text-[#242D28] mb-1">
                  Material / Item Category
                </label>
                <input
                  id="pk-mat"
                  type="text"
                  value={materialCategory}
                  onChange={(e) => setMaterialCategory(e.target.value)}
                  className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3 py-2.5 text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="pk-title" className="block text-xs font-medium text-[#242D28] mb-1">
                Item Summary Title
              </label>
              <input
                id="pk-title"
                type="text"
                value={itemTitle}
                onChange={(e) => setItemTitle(e.target.value)}
                placeholder="e.g., 12 kg bundled newspapers and cardboard"
                className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3.5 py-2.5 text-sm"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="pk-weight" className="block text-xs font-medium text-[#242D28] mb-1">
                  Estimated Weight (kg)
                </label>
                <input
                  id="pk-weight"
                  type="number"
                  min={0.5}
                  step={0.5}
                  value={estimatedWeightKg}
                  onChange={(e) => setEstimatedWeightKg(Math.max(0.5, Number(e.target.value)))}
                  className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3 py-2.5 text-sm font-mono tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="pk-units" className="block text-xs font-medium text-[#242D28] mb-1">
                  Unit / Item Count (Optional)
                </label>
                <input
                  id="pk-units"
                  type="number"
                  min={1}
                  step={1}
                  value={unitCount}
                  onChange={(e) => setUnitCount(e.target.value)}
                  placeholder="e.g. 1"
                  className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3 py-2.5 text-sm font-mono tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="pk-desc" className="block text-xs font-medium text-[#242D28] mb-1">
                  Condition / Defect Notes (Optional)
                </label>
                <input
                  id="pk-desc"
                  type="text"
                  value={itemDescription}
                  onChange={(e) => setItemDescription(e.target.value)}
                  placeholder="Clean, dry-sorted, or defect details"
                  className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            <OptionalAiAssistPanel
              description={`${itemTitle} ${itemDescription}`}
              onApplySuggestion={(s) => {
                if (s.suggestedTitle) setItemTitle(s.suggestedTitle);
                if (s.suggestedDescription) setItemDescription(s.suggestedDescription);
                if (s.suggestedMaterial) setMaterialCategory(s.suggestedMaterial);
                if (s.suggestedServiceCategory) setServiceCategory(s.suggestedServiceCategory);
              }}
            />

            {serviceCategory === 'e-waste' && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-3">
                <div className="flex items-start gap-2.5 text-sm text-amber-950">
                  <AlertTriangle className="w-5 h-5 shrink-0 text-amber-700 mt-0.5" />
                  <p>
                    <strong>Mandatory E-Waste & Battery Safety:</strong> Tape battery terminals,
                    isolate any swollen or damaged lithium-ion cells in a non-conductive container,
                    erase personal device data, and never crush electronics.
                  </p>
                </div>
                <label className="flex items-center gap-2 text-xs font-medium text-amber-950 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={batterySafetyConfirmed}
                    onChange={(e) => setBatterySafetyConfirmed(e.target.checked)}
                    className="rounded border-amber-600"
                  />
                  <span>
                    I confirm batteries are safely isolated and personal data is erased before pickup.
                  </span>
                </label>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  if (itemTitle.trim().length < 2 || materialCategory.trim().length < 2) {
                    setError('Enter an item title and material to continue.');
                    return;
                  }
                  if (serviceCategory === 'e-waste' && !batterySafetyConfirmed) {
                    setError('Confirm the e-waste safety instructions to continue.');
                    return;
                  }
                  setError(null);
                  setPhotosOpened(true);
                  setStep(2);
                }}
                className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium hover:bg-[#287A50]"
              >
                {local("Continue to Photos", "तस्वीरों पर जाएँ")}
              </button>
            </div>
          </div>
        )}

        {photosOpened && (
          <section hidden={step !== 2} className="space-y-5">
            <CameraImageUploader
              scope="collections"
              entityId={entityId}
              photos={photos}
              onChange={setPhotos}
            />
            <div className="flex justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2.5 rounded-xl border border-[#242D28]/20 text-sm font-medium"
              >
                {local("Back", "वापस")}
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium hover:bg-[#287A50]"
              >
                {local("Continue to Location", "स्थान पर जाएँ")}
              </button>
            </div>
          </section>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <LocationPicker value={location} onChange={setLocation} />
            <div className="flex justify-between">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2.5 rounded-xl border border-[#242D28]/20 text-sm font-medium"
              >
                {local("Back", "वापस")}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!location.street.trim()) {
                    setError('Enter a street address to continue.');
                    return;
                  }
                  setError(null);
                  setStep(4);
                }}
                className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium hover:bg-[#287A50]"
              >
                {local("Continue to Partner & Payment", "भागीदार और भुगतान पर जाएँ")}
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pk-partner" className="block text-xs font-medium text-[#242D28] mb-1">
                  {local("Participating Partner", "संग्रह भागीदार")}
                </label>
                <select
                  id="pk-partner"
                  disabled={!selectedPartner}
                  value={selectedPartner?.id || ''}
                  onChange={(e) => setPartnerId(e.target.value)}
                  className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3 py-2.5 text-sm"
                >
                  {!selectedPartner && <option>No available partner for this service</option>}
                  {matchingPartners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="pk-date" className="block text-xs font-medium text-[#242D28] mb-1">
                    {local("Pickup Date", "पिकअप की तारीख")}
                  </label>
                  <input
                    id="pk-date"
                    type="date"
                    min={pickupDateInJabalpur()}
                    value={slotDate}
                    onChange={(e) => setSlotDate(e.target.value)}
                    className="w-full rounded-lg border border-[#242D28]/20 bg-white px-2.5 py-2.5 text-sm font-mono"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="pk-slot" className="block text-xs font-medium text-[#242D28] mb-1">
                    {local("Time Slot", "समय")}
                  </label>
                  <select
                    id="pk-slot"
                    value={slotWindow}
                    onChange={(e) => setSlotWindow(e.target.value)}
                    className="w-full rounded-lg border border-[#242D28]/20 bg-white px-2.5 py-2.5 text-sm"
                  >
                    {PICKUP_TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <details open className="checkout-summary">
              <summary>{local("Pickup summary", "पिकअप का सार")}</summary>
              <dl>
                <div><dt>Item</dt><dd>{itemTitle}</dd></div>
                <div><dt>{local("Estimated weight", "अनुमानित वज़न")}</dt><dd>{estimatedWeightKg} kg</dd></div>
                <div><dt>{local("Pickup address", "पिकअप का पता")}</dt><dd>{location.street}, {location.locality}</dd></div>
              </dl>
            </details>

            {/* Indicative Value Summary */}
            <div className="p-4 rounded-xl bg-[#EFECE1] flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-[#55615A]">
                  {paymentDirection === 'partner_pays'
                    ? 'Indicative Scrap Payout (subject to scale weighing)'
                    : paymentDirection === 'citizen_pays'
                    ? 'Indicative Inspection / Service Charge'
                    : 'No monetary charge (Donation / Exchange / Standard Recycle)'}
                </p>
                <p className="font-mono text-2xl font-semibold text-[#163D2B] tabular-nums">
                  {formatInrFromPaise(indicativePricePaise)}
                </p>
              </div>
              <span className="text-xs text-[#55615A]">
                Final amount is settled only after verified weight & mutual confirmation.
              </span>
            </div>

            {/* Payment Method Selection UI */}
            {paymentDirection !== 'none' && (
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#92785C]">
                  {paymentDirection === 'partner_pays'
                    ? 'Scrap Payout Preference'
                    : 'Service Payment Preference'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('upi')}
                    aria-pressed={paymentMethod === 'upi'}
                    className={`p-3.5 rounded-xl border text-left transition-colors ${
                      paymentMethod === 'upi'
                        ? 'border-[#163D2B] bg-[#CDE89A]/25'
                        : 'border-[#242D28]/20 bg-white'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#163D2B]">{t.payments.upi}</p>
                    <p className="text-xs text-[#55615A] mt-0.5">
                      {privateProfile?.maskedUpiId
                        ? `Linked payout ID: ${privateProfile.maskedUpiId}`
                        : 'External UPI app initiation / payout preference'}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cash_on_pickup')}
                    aria-pressed={paymentMethod === 'cash_on_pickup'}
                    className={`p-3.5 rounded-xl border text-left transition-colors ${
                      paymentMethod === 'cash_on_pickup'
                        ? 'border-[#163D2B] bg-[#CDE89A]/25'
                        : 'border-[#242D28]/20 bg-white'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#163D2B]">
                      {t.payments.cashOnPickup}
                    </p>
                    <p className="text-xs text-[#55615A] mt-0.5">
                      Settle directly at handover with receipt logging
                    </p>
                  </button>

                  <div
                    aria-disabled="true"
                    className="p-3.5 rounded-xl border border-[#242D28]/10 bg-[#EFECE1]/60 opacity-75 cursor-not-allowed"
                  >
                    <p className="text-sm font-medium text-[#55615A] flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{local("Credit card", "क्रेडिट कार्ड")}</span>
                    </p>
                    <p className="text-xs text-[#92785C] mt-0.5">
                      {local("Online payments are currently unavailable", "ऑनलाइन भुगतान अभी उपलब्ध नहीं है")}
                    </p>
                  </div>

                  <div aria-disabled="true" className="p-3.5 rounded-xl border border-[#242D28]/10 bg-ivory-surface text-charcoal-muted">
                    <p className="text-sm font-medium flex items-center gap-1.5"><Lock className="size-3.5" aria-hidden="true" /> {local("Debit card", "डेबिट कार्ड")}</p>
                    <p className="text-xs mt-1">Gateway unavailable</p>
                  </div>

                  <div
                    aria-disabled="true"
                    className="p-3.5 rounded-xl border border-[#242D28]/10 bg-[#EFECE1]/60 opacity-75 cursor-not-allowed"
                  >
                    <p className="text-sm font-medium text-[#55615A] flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{local("Net Banking", "नेट बैंकिंग")}</span>
                    </p>
                    <p className="text-xs text-[#92785C] mt-0.5">
                      {local("Online payments are currently unavailable", "ऑनलाइन भुगतान अभी उपलब्ध नहीं है")}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#242D28]/10">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-4 py-2.5 rounded-xl border border-[#242D28]/20 text-sm font-medium"
              >
                {local("Back", "वापस")}
              </button>
              {demoMode && operationalConfig.liveCollectionsEnabled && (
                <Link className="text-link" to="/login" state={{ returnTo: route.pathname + route.search }}>Sign in for a live pickup</Link>
              )}
              <button
                type="submit"
                disabled={submitting || authLoading || !selectedPartner || (!demoMode && !operationalConfig.liveCollectionsEnabled)}
                className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium hover:bg-[#287A50] disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>{submitting ? 'Registering request…' : __RELOOP_FIXTURES__ && demoMode ? 'Confirm demo pickup' : local("Confirm Pickup Booking", "पिकअप की पुष्टि करें")}</span>
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
};
