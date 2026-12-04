import React, { lazy, Suspense, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, ShieldCheck, Trash2 } from 'lucide-react';
import { useReLoop } from '../context/ReLoopContext';
import { SafeImage } from '../components/SafeImage';
import type { UploadedPhotoItem } from '../features/camera/CameraImageUploader';
import { formatUserError } from '../lib/firebaseErrors';
import { formatInrFromPaise } from '../lib/lifecycle';
import { listingImageTransitionName } from '../lib/motion';

const CameraImageUploader = lazy(() =>
  import('../features/camera/CameraImageUploader').then((m) => ({ default: m.CameraImageUploader }))
);

export const ListingDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    listings,
    savedListingIds,
    toggleSavedListing,
    firebaseUser,
    demoMode,
    editListing,
    updateListingAvailability,
    deleteListing,
  } = useReLoop();

  const listing = listings.find((l) => l.id === id);
  const [edit, setEdit] = useState<{ title: string; description: string; retainedImages: string[] }>();
  const [newPhotos, setNewPhotos] = useState<UploadedPhotoItem[]>([]);
  const [editError, setEditError] = useState('');
  const [saving, setSaving] = useState(false);
  const [selection, setSelection] = useState({ listingId: id, index: 0 });
  const selectedIdx = selection.listingId === id ? selection.index : 0;

  if (!listing) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-[#163D2B]">Listing not found</h1>
        <p className="text-sm text-[#55615A]">
          This listing may have been removed or completed.
        </p>
        <Link
          to="/marketplace"
        viewTransition
          className="inline-flex px-5 py-2.5 rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium"
        >
          Back to Marketplace
        </Link>
      </div>
    );
  }

  const isSaved = savedListingIds.includes(listing.id);
  const related = listings.filter((item) => item.id !== listing.id && item.status === 'active' && item.serviceCategory === listing.serviceCategory).slice(0, 3);
  const isOwner =
    (firebaseUser && listing.ownerUid === firebaseUser.uid) ||
    (demoMode && listing.ownerUid === 'demo-citizen-user');

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <Link
        to="/marketplace"
        viewTransition
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#55615A] hover:text-[#163D2B]"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Marketplace</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sticky Gallery Left */}
        <div className="lg:col-span-7 space-y-3">
          <div className="rounded-2xl overflow-hidden border border-[#242D28]/12 bg-white" style={{ viewTransitionName: listingImageTransitionName(listing.id) }}>
            <SafeImage
              src={listing.imageUrls[selectedIdx] || listing.imageUrls[0]}
              alt={listing.title}
              aspectClassName="aspect-[4/3]"
            />
          </div>
          {listing.imageUrls.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {listing.imageUrls.map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setSelection({ listingId: id, index: idx })}
                  aria-pressed={selectedIdx === idx}
                  className={`rounded-lg overflow-hidden border ${
                    selectedIdx === idx ? 'border-[#163D2B] ring-2 ring-[#287A50]' : 'border-[#242D28]/15'
                  }`}
                >
                  <SafeImage src={url} alt={`${listing.title} photo ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Contiguous Purchase / Request Module Right */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-[#242D28]/12 p-6 space-y-5">
          <div className="space-y-2">
            <p className="text-xs text-[#55615A]">
              <span>{listing.serviceCategory}</span>
              <span aria-hidden="true"> · </span>
              <span>{listing.generalLocality}, Jabalpur</span>
              {__RELOOP_FIXTURES__ && listing.isDemoData && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="text-[#92785C]">Synthetic Demo Listing</span>
                </>
              )}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#163D2B]">
              {listing.title}
            </h1>
            <p className="font-mono text-xl font-semibold text-[#287A50] tabular-nums">
              {listing.indicativePricePaise > 0
                ? formatInrFromPaise(listing.indicativePricePaise)
                : 'Free / Exchange'}
            </p>
          </div>

          <p className="text-sm text-[#55615A] leading-relaxed">{listing.description}</p>

          <dl className="grid grid-cols-2 gap-3 py-4 border-y border-[#242D28]/10 text-sm">
            <div>
              <dt className="text-xs text-[#55615A]">Material</dt>
              <dd className="font-medium text-[#163D2B]">{listing.materialCategory}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#55615A]">Condition</dt>
              <dd className="font-medium text-[#163D2B]">{listing.condition.replace('_', ' ')}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#55615A]">Quantity</dt>
              <dd className="font-mono font-medium text-[#163D2B] tabular-nums">
                {listing.quantity}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#55615A]">Availability</dt>
              <dd className="font-medium text-[#163D2B]">{listing.availability}</dd>
            </div>
          </dl>

          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              to={`/pickup?category=${listing.serviceCategory}&title=${encodeURIComponent(listing.title)}&material=${encodeURIComponent(listing.materialCategory)}`}
              className="flex-1 inline-flex items-center justify-center px-5 py-3 min-h-[44px] rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium hover:bg-[#287A50] transition-colors"
            >
              Request Pickup / Exchange
            </Link>
            <button
              type="button"
              onClick={() => toggleSavedListing(listing.id)}
              className={`inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-xl border text-sm font-medium ${
                isSaved
                  ? 'bg-[#EFECE1] border-[#163D2B] text-[#163D2B]'
                  : 'border-[#242D28]/20 text-[#242D28]'
              }`}
            >
              <Bookmark className="w-4 h-4" aria-hidden="true" />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
          </div>

          {isOwner && (
            <div className="pt-4 border-t border-[#242D28]/10 space-y-3">
              <p className="text-xs font-semibold text-[#163D2B]">Manage Your Listing</p>
              {edit ? (
                <form
                  className="grid gap-3"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (newPhotos.some((p) => ['processing', 'uploading', 'failed'].includes(p.status))) {
                      setEditError('Wait for photo uploads to finish or remove failed photos.');
                      return;
                    }
                    const uploadedUrls = newPhotos
                      .filter((p) => p.status === 'uploaded' || p.status === 'demo_local')
                      .map((p) => p.downloadUrl);
                    const nextImages = [...edit.retainedImages, ...uploadedUrls].slice(0, 6);
                    setSaving(true);
                    setEditError('');
                    void editListing(listing.id, {
                      title: edit.title,
                      description: edit.description,
                      imageUrls: nextImages,
                    })
                      .then(() => {
                        setEdit(undefined);
                        setNewPhotos([]);
                      })
                      .catch((err) => setEditError(formatUserError(err, 'Could not save your listing changes.')))
                      .finally(() => setSaving(false));
                  }}
                >
                  <label className="grid gap-1 text-xs font-medium text-[#163D2B]">
                    Title
                    <input
                      className="rounded border border-[#242D28]/20 p-2 text-sm"
                      required
                      minLength={3}
                      maxLength={120}
                      value={edit.title}
                      onChange={(event) => setEdit({ ...edit, title: event.target.value })}
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium text-[#163D2B]">
                    Description
                    <textarea
                      className="rounded border border-[#242D28]/20 p-2 text-sm"
                      required
                      minLength={10}
                      maxLength={1500}
                      value={edit.description}
                      onChange={(event) => setEdit({ ...edit, description: event.target.value })}
                    />
                  </label>
                  {edit.retainedImages.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-[#163D2B]">Current Photos</p>
                      <div className="grid grid-cols-3 gap-2">
                        {edit.retainedImages.map((url) => (
                          <div key={url} className="relative rounded-lg overflow-hidden border border-[#242D28]/15">
                            <SafeImage src={url} alt={listing.title} />
                            <button
                              type="button"
                              onClick={() =>
                                setEdit({
                                  ...edit,
                                  retainedImages: edit.retainedImages.filter((u) => u !== url),
                                })
                              }
                              className="w-full py-1 bg-white/95 text-[11px] font-medium text-red-700 hover:bg-red-50"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {edit.retainedImages.length < 6 && (
                    <Suspense fallback={<p role="status" className="text-xs text-[#55615A]">Loading photo uploader…</p>}>
                      <CameraImageUploader
                        scope="listings"
                        entityId={listing.id}
                        photos={newPhotos}
                        onChange={setNewPhotos}
                        maxPhotos={Math.max(0, 6 - edit.retainedImages.length)}
                      />
                    </Suspense>
                  )}
                  <div className="flex gap-2">
                    <button className="action-primary" disabled={saving}>
                      Save changes
                    </button>
                    <button
                      type="button"
                      className="action-secondary"
                      disabled={saving}
                      onClick={() => {
                        setEdit(undefined);
                        setNewPhotos([]);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  className="action-secondary"
                  onClick={() => {
                    setEdit({
                      title: listing.title,
                      description: listing.description,
                      retainedImages: listing.imageUrls,
                    });
                    setNewPhotos([]);
                  }}
                >
                  Edit listing
                </button>
              )}
              {editError && <p role="alert" className="text-sm text-red-800">{editError}</p>}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void updateListingAvailability(
                      listing.id,
                      listing.availability === 'available' ? 'reserved' : 'available'
                    ).catch((err) => setEditError(formatUserError(err, 'Could not update listing availability.')))
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#EFECE1] text-xs font-medium text-[#163D2B]"
                >
                  Mark as {listing.availability === 'available' ? 'Reserved' : 'Available'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await deleteListing(listing.id);
                      navigate('/marketplace');
                    } catch (err) {
                      setEditError(formatUserError(err, 'Could not delete the listing. Please try again.'));
                    }
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          )}

          <p className="flex items-start gap-2 text-xs text-[#55615A]">
            <ShieldCheck className="w-4 h-4 text-[#287A50] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Exact street addresses are never shown publicly. Handover details are disclosed only
              to confirmed collection participants.
            </span>
          </p>
        </div>
      </div>
      {related.length > 0 && (
        <section className="border-t border-[#242D28]/10 pt-5">
          <h2 className="font-display text-2xl text-forest">Related listings</h2>
          <ul className="divide-y divide-[#242D28]/10">
            {related.map((item) => (
              <li key={item.id}><Link to={`/listings/${item.id}`} className="text-link">{item.title}</Link></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
