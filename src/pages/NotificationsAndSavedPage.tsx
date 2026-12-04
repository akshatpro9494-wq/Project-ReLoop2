import React from 'react';
import { Link } from 'react-router-dom';
import { Bell, Bookmark, Check, Trash2 } from 'lucide-react';
import { useReLoop } from '../context/ReLoopContext';
import { SafeImage } from '../components/SafeImage';
import { formatInrFromPaise } from '../lib/lifecycle';

export const NotificationsPage: React.FC = () => {
  const language = useReLoop().lang;
  const local = (english: string, hindi: string) => language === 'hi' ? hindi : english;
  const { notifications, markNotificationRead } = useReLoop();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <header className="space-y-1 border-b border-[#242D28]/10 pb-5">
        <h1 className="font-display text-3xl font-semibold text-[#163D2B]">{local("Notifications", "सूचनाएँ")}</h1>
        <p className="text-sm text-[#55615A]">
          Pickup confirmations, partner updates, and reconciliation alerts.
        </p>
      </header>

      {notifications.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white border border-[#242D28]/12 text-center space-y-3">
          <Bell className="w-6 h-6 mx-auto text-[#55615A]" aria-hidden="true" />
          <p className="text-sm text-[#55615A]">You are all caught up.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-5 rounded-2xl border flex flex-wrap items-start justify-between gap-4 ${
                n.read
                  ? 'bg-white border-[#242D28]/10'
                  : 'bg-[#CDE89A]/25 border-[#287A50]/35'
              }`}
            >
              <div className="space-y-1 max-w-xl">
                <div className="flex items-center gap-2 text-xs text-[#55615A]">
                  <span>{n.read ? 'Read' : 'Unread'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
                <h2 className="font-semibold text-[#163D2B]">{n.title}</h2>
                <p className="text-sm text-[#55615A]">{n.body}</p>
                {n.deepLink && (
                  <Link
                    to={n.deepLink}
                    className="inline-block pt-1 text-xs font-medium text-[#287A50] hover:underline"
                  >
                    Open details
                  </Link>
                )}
              </div>

              {!n.read && (
                <button
                  type="button"
                  onClick={() => void markNotificationRead(n.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl border border-[#242D28]/15 bg-white text-xs font-medium text-[#163D2B] hover:bg-[#EFECE1]"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Mark Read</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const SavedItemsPage: React.FC = () => {
  const language = useReLoop().lang;
  const local = (english: string, hindi: string) => language === 'hi' ? hindi : english;
  const { listings, savedListingIds, toggleSavedListing } = useReLoop();
  const savedItems = listings.filter((item) => savedListingIds.includes(item.id));

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <header className="space-y-1 border-b border-[#242D28]/10 pb-5">
        <h1 className="font-display text-3xl font-semibold text-[#163D2B]">Saved Items</h1>
        <p className="text-sm text-[#55615A]">
          Bookmarked marketplace reuse, repair, and donation listings.
        </p>
      </header>

      {savedItems.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white border border-[#242D28]/12 text-center space-y-3">
          <Bookmark className="w-6 h-6 mx-auto text-[#55615A]" aria-hidden="true" />
          <p className="text-sm text-[#55615A]">No saved listings yet.</p>
          <Link
            to="/marketplace"
            className="inline-flex px-4 py-2 rounded-xl bg-[#163D2B] text-[#F7F6EF] text-sm font-medium"
          >
            Browse Marketplace
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedItems.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl bg-white border border-[#242D28]/12 overflow-hidden flex flex-col"
            >
              <Link to={`/listings/${item.id}`} className="aspect-[4/3] bg-[#EFECE1] block">
                <SafeImage
                  src={item.imageUrls[0]}
                  alt={item.title}
                  className="w-full h-full object-cover"
                />
              </Link>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs text-[#55615A]">
                    {item.serviceCategory} · {item.generalLocality}
                  </p>
                  <Link
                    to={`/listings/${item.id}`}
                    className="font-display text-lg font-semibold text-[#163D2B] hover:underline block"
                  >
                    {item.title}
                  </Link>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#242D28]/10">
                  <span className="font-mono text-sm font-semibold text-[#163D2B] tabular-nums">
                    {item.indicativePricePaise > 0
                      ? formatInrFromPaise(item.indicativePricePaise)
                      : 'Free / Exchange'}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleSavedListing(item.id)}
                    className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline min-h-[44px]"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
