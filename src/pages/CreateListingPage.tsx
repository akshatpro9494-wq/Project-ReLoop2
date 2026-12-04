import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useReLoop } from '../context/ReLoopContext';
import type { UploadedPhotoItem } from '../features/camera/CameraImageUploader';
import { OptionalAiAssistPanel } from '../features/ai/OptionalAiAssistPanel';
import { formatUserError } from '../lib/firebaseErrors';
import { JABALPUR_LOCALITIES } from '../lib/jabalpur';
import { deleteLocalDraft, getLocalDraft, saveLocalDraft } from '../lib/drafts';
import { itemConditionSchema, listingInputSchema, serviceCategorySchema } from '../schemas/reloop';
import type { ItemCondition, ServiceCategory } from '../types/domain';

const CameraImageUploader = lazy(() => import('../features/camera/CameraImageUploader').then((module) => ({ default: module.CameraImageUploader })));
const steps = ['Category', 'Photos', 'Item details', 'Location', 'Review'];

const DRAFT_ID = 'draft_create_listing';

export const CreateListingPage: React.FC = () => {
  const language = useReLoop().lang;
  const local = (english: string, hindi: string) => language === 'hi' ? hindi : english;
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const route = useLocation();
  const { createListing, demoMode, operationalConfig, authLoading } = useReLoop();
  const [step, setStep] = useState(0);
  const [openedPhotos, setOpenedPhotos] = useState(false);
  const inFlight = useRef(false);

  const initialCat = serviceCategorySchema.safeParse(searchParams.get('category')).data ?? 'exchange';

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [serviceCategory, setServiceCategory] = useState<ServiceCategory>(initialCat);
  const [materialCategory, setMaterialCategory] = useState('Paper & Cardboard');
  const [condition, setCondition] = useState<ItemCondition>('good');
  const [quantity, setQuantity] = useState(1);
  const [estimatedWeightKg, setEstimatedWeightKg] = useState<number>(2);
  const [indicativeRupees, setIndicativeRupees] = useState<number>(0);
  const [generalLocality, setGeneralLocality] = useState<string>(JABALPUR_LOCALITIES[0]);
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

  const [draftState, setDraftState] = useState<'idle' | 'saved_locally'>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [entityId] = useState(() => `lst_${crypto.randomUUID()}`);

  // Recover offline draft if saved locally
  useEffect(() => {
    void getLocalDraft(DRAFT_ID).then((draft) => {
      if (!draft?.payload) return;
      const p = draft.payload;
      const category = serviceCategorySchema.safeParse(p.serviceCategory);
      const storedCondition = itemConditionSchema.safeParse(p.condition);
      if (category.success && !searchParams.has('category')) setServiceCategory(category.data);
      if (storedCondition.success) setCondition(storedCondition.data);
      if (typeof p.quantity === 'number') setQuantity(p.quantity);
      if (typeof p.estimatedWeightKg === 'number') setEstimatedWeightKg(p.estimatedWeightKg);
      if (typeof p.indicativeRupees === 'number') setIndicativeRupees(p.indicativeRupees);
      if (typeof p.title === 'string' && p.title) setTitle(p.title);
      if (typeof p.description === 'string' && p.description) setDescription(p.description);
      if (typeof p.materialCategory === 'string') setMaterialCategory(p.materialCategory);
      if (typeof p.generalLocality === 'string') setGeneralLocality(p.generalLocality);
      setDraftState('saved_locally');
    });
  }, [searchParams]);

  // Persist local draft automatically in IndexedDB
  useEffect(() => {
    if ((!title && !description) || submitting) return;
    const timer = setTimeout(() => {
      void saveLocalDraft({
        id: DRAFT_ID,
        kind: 'listing',
        payload: { title, description, serviceCategory, materialCategory, generalLocality, condition, quantity, estimatedWeightKg, indicativeRupees },
        syncState: 'saved_locally',
        updatedAt: new Date().toISOString(),
      }).then(() => setDraftState('saved_locally')).catch(() => setDraftState('idle'));
    }, 500);
    return () => clearTimeout(timer);
  }, [title, description, serviceCategory, materialCategory, generalLocality, condition, quantity, estimatedWeightKg, indicativeRupees, submitting]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlight.current || authLoading) return;
    setError(null);
    if (step < steps.length - 1) {
      if (step === 0) setOpenedPhotos(true);
      if (step === 2 && (title.trim().length < 3 || description.trim().length < 10 || materialCategory.trim().length < 2)) {
        setError('Enter an item title, a material, and at least 10 characters of description.');
        return;
      }
      setStep((current) => current + 1);
      return;
    }

    const hasUploading = photos.some((p) => ['processing', 'uploading', 'failed'].includes(p.status));
    if (hasUploading) {
      setError('Wait for image processing to finish or remove failed photos before publishing.');
      return;
    }

    const imageUrls = photos
      .filter((p) => p.status === 'uploaded' || p.status === 'demo_local')
      .map((p) => p.downloadUrl);

    const parsed = listingInputSchema.safeParse({
      title,
      description,
      serviceCategory,
      materialCategory,
      condition,
      quantity,
      estimatedWeightKg,
      indicativePricePaise: serviceCategory === 'donate' ? 0 : Math.round(indicativeRupees * 100),
      imageUrls,
      generalLocality,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check listing fields and try again.');
      return;
    }

    inFlight.current = true;
    setSubmitting(true);
    try {
      const created = await createListing(parsed.data, entityId);
      retainDemoPhotos.current = created.isDemoData;
      await deleteLocalDraft(DRAFT_ID);
      navigate(`/listings/${created.id}`);
    } catch (err) {
      setError(formatUserError(err, 'Failed to publish listing.'));
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.12em] text-[#92785C] font-medium">
          {__RELOOP_FIXTURES__ && demoMode ? 'Public Demo Listing' : 'Publish to ReLoop Marketplace'}
        </p>
        <h1 className="font-display text-3xl font-semibold text-[#163D2B]">
          {local("Create Circular Listing", "वस्तु सूचीबद्ध करें")}
        </h1>
        <p className="text-sm text-[#55615A]">
          Only your generalized locality is published. Drafts are saved locally in IndexedDB until
          you submit.
        </p>
        {draftState === 'saved_locally' && (
          <div className="flex items-center justify-between text-xs text-[#92785C] bg-[#EFECE1] px-3 py-2 rounded-lg">
            <span role="status">Draft saved on this device.</span>
            <button
              type="button"
              onClick={() => {
                void deleteLocalDraft(DRAFT_ID);
                setTitle('');
                setDescription('');
                setDraftState('idle');
              }}
              className="underline font-medium text-[#163D2B]"
            >
              Discard Draft
            </button>
          </div>
        )}
      </div>

      <ol className="wizard-steps" aria-label="Listing steps">
        {steps.map((label, index) => <li key={label} aria-current={step === index ? 'step' : undefined}><span>{index + 1}</span>{label}</li>)}
      </ol>
      <form onSubmit={handleSubmit} className="workflow-panel space-y-6">
        {step === 0 && <section className="stage-panel">
          <div>
            <label htmlFor="lst-cat" className="block text-xs font-medium text-[#242D28] mb-1">
              {local("Service Category", "सेवा श्रेणी")}
            </label>
            <select
              id="lst-cat"
              value={serviceCategory}
              onChange={(e) => setServiceCategory(e.target.value as ServiceCategory)}
              className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3 py-2.5 text-sm"
            >
              <option value="exchange">Exchange</option>
              <option value="donate">Donate</option>
              <option value="recycle">Recycle</option>
              <option value="e-waste">E-Waste</option>
              <option value="repair">Repair</option>
              <option value="sell-scrap">Sell Scrap</option>
            </select>
          </div>

        </section>}
        {openedPhotos && <section hidden={step !== 1} className="stage-panel">
          <Suspense fallback={<p role="status">Preparing photo tools…</p>}>
            <CameraImageUploader scope="listings" entityId={entityId} photos={photos} onChange={setPhotos} />
          </Suspense>
        </section>}
        {step === 2 && <section className="stage-panel space-y-5">
        <div>
          <label htmlFor="lst-title" className="block text-xs font-medium text-[#242D28] mb-1">
            {local("Item Title", "वस्तु का नाम")}
          </label>
          <input
            id="lst-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Teakwood Study Chair or Bundled Newspapers"
            className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3.5 py-2.5 text-sm"
            required
          />
        </div>

        <div>
          <label htmlFor="lst-desc" className="block text-xs font-medium text-[#242D28] mb-1">
            {local("Description & Condition Notes", "विवरण और स्थिति")}
          </label>
          <textarea
            id="lst-desc"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe dimensions, age, working condition, or exchange preferences..."
            className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3.5 py-2.5 text-sm"
            required
          />
        </div>

        <OptionalAiAssistPanel
          description={`${title} ${description}`}
          onApplySuggestion={(s) => {
            if (s.suggestedTitle) setTitle(s.suggestedTitle);
            if (s.suggestedDescription) setDescription(s.suggestedDescription);
            if (s.suggestedMaterial) setMaterialCategory(s.suggestedMaterial);
            if (s.suggestedServiceCategory) setServiceCategory(s.suggestedServiceCategory);
          }}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="lst-mat" className="block text-xs font-medium text-[#242D28] mb-1">
              {local("Material", "सामग्री")}
            </label>
            <input
              id="lst-mat"
              type="text"
              value={materialCategory}
              onChange={(e) => setMaterialCategory(e.target.value)}
              className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3 py-2 text-sm"
              required
            />
          </div>

          <div>
            <label htmlFor="lst-cond" className="block text-xs font-medium text-[#242D28] mb-1">
              {local("Condition", "स्थिति")}
            </label>
            <select
              id="lst-cond"
              value={condition}
              onChange={(e) => setCondition(e.target.value as ItemCondition)}
              className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3 py-2 text-sm"
            >
              <option value="like_new">Like New</option>
              <option value="good">Good</option>
              <option value="fair">Fair</option>
              <option value="for_parts">For Parts</option>
              <option value="scrap">Scrap</option>
            </select>
          </div>

          <div>
            <label htmlFor="lst-qty" className="block text-xs font-medium text-[#242D28] mb-1">
              {local("Quantity", "मात्रा")}
            </label>
            <input
              id="lst-qty"
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
              className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3 py-2 text-sm font-mono tabular-nums"
            />
          </div>

        </div>
        </section>}
        {step === 3 && <section className="stage-panel space-y-3">
          <div>
            <label htmlFor="lst-loc" className="block text-xs font-medium text-[#242D28] mb-1">
              {local("General Locality (Jabalpur)", "क्षेत्र (जबलपुर)")}
            </label>
            <select
              id="lst-loc"
              value={generalLocality}
              onChange={(e) => setGeneralLocality(e.target.value)}
              className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3 py-2.5 text-sm"
            >
              {JABALPUR_LOCALITIES.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <p className="text-sm text-charcoal-muted">Choose the public neighborhood. A precise pickup address can be shared privately when scheduling a collection.</p>
        </section>}
        {step === 4 && <section className="stage-panel space-y-4">
          <dl className="checkout-summary">
            <div><dt className="font-semibold">Item</dt><dd>{title}</dd></div>
            <div><dt className="font-semibold">Locality</dt><dd>{generalLocality}</dd></div>
            <div><dt className="font-semibold">{local("Photos", "तस्वीरें")}</dt><dd>{photos.filter((photo) => photo.status === 'uploaded' || photo.status === 'demo_local').length}</dd></div>
          </dl>
          {serviceCategory !== 'donate' && <div>
            <label htmlFor="lst-price" className="block text-xs font-medium text-[#242D28] mb-1">
              Indicative ₹ (0 = Free)
            </label>
            <input
              id="lst-price"
              type="number"
              min={0}
              step="0.01"
              value={indicativeRupees}
              onChange={(e) => setIndicativeRupees(Math.max(0, Number(e.target.value)))}
              className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3 py-2 text-sm font-mono tabular-nums"
            />
            </div>}
          {demoMode && operationalConfig.liveListingsEnabled && (
            <Link className="text-link" to="/login" state={{ returnTo: route.pathname + route.search }}>Sign in to publish a live listing</Link>
          )}
        </section>}

        {error && (
          <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              setError(null);
              if (step === 0) navigate('/marketplace');
              else setStep(step - 1);
            }}
            className="px-4 py-2.5 rounded-xl border border-[#242D28]/20 text-sm font-medium text-[#242D28]"
          >
            {step === 0 ? local("Cancel", "रद्द करें") : local("Back", "वापस")}
          </button>
          <button
            type="submit"
            disabled={submitting || authLoading || (step === 4 && !demoMode && !operationalConfig.liveListingsEnabled)}
            className="px-6 py-2.5 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium hover:bg-[#287A50] disabled:opacity-50"
          >
            {submitting ? 'Publishing…' : step < 4 ? local("Continue", "जारी रखें") : __RELOOP_FIXTURES__ && demoMode ? 'Create demo listing' : local("Publish listing", "लिस्टिंग प्रकाशित करें")}
          </button>
        </div>
      </form>
    </div>
  );
};
