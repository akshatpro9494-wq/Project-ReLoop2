/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy } from 'react';
import { createBrowserRouter, createRoutesFromElements, Outlet, Route, RouterProvider, ScrollRestoration, Link, useLocation } from 'react-router-dom';
import { isFirebaseConfigured } from './lib/firebaseConfig';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ReLoopProvider, useReLoop } from './context/ReLoopContext';
const CreateListingPage = lazy(() => import('./pages/CreateListingPage').then((m) => ({ default: m.CreateListingPage })));
import { HomePage } from './pages/HomePage';
const InfoPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.InfoPage })));
const ListingDetailPage = lazy(() => import('./pages/ListingDetailPage').then((m) => ({ default: m.ListingDetailPage })));
const MarketplacePage = lazy(() => import('./pages/MarketplacePage').then((m) => ({ default: m.MarketplacePage })));
const NotificationsPage = lazy(() => import('./pages/NotificationsAndSavedPage').then((m) => ({ default: m.NotificationsPage })));
const SavedItemsPage = lazy(() => import('./pages/NotificationsAndSavedPage').then((m) => ({ default: m.SavedItemsPage })));
const OrderDetailPage = lazy(() => import('./pages/OrderDetailPage').then((m) => ({ default: m.OrderDetailPage })));
const OrdersPage = lazy(() => import('./pages/OrdersPage').then((m) => ({ default: m.OrdersPage })));
const PartnersPage = lazy(() => import('./pages/PartnersPage').then((m) => ({ default: m.PartnersPage })));
const ProfileAndSettingsPage = lazy(() => import('./pages/ProfileAndSettingsPage').then((m) => ({ default: m.ProfileAndSettingsPage })));
const ServicesPage = lazy(() => import('./pages/ServicesPage').then((m) => ({ default: m.ServicesPage })));

// Route-level code splitting for heavy map/camera/portal modules
const PickupSchedulePage = lazy(() =>
  import('./pages/PickupSchedulePage').then((m) => ({ default: m.PickupSchedulePage }))
);
const DashboardAndImpactPage = lazy(() =>
  import('./pages/DashboardAndImpactPage').then((m) => ({ default: m.DashboardAndImpactPage }))
);
const CollectorPortalPage = lazy(() =>
  import('./pages/CollectorPortalPage').then((m) => ({ default: m.CollectorPortalPage }))
);
const PartnerPortalPage = lazy(() =>
  import('./pages/PartnerPortalPage').then((m) => ({ default: m.PartnerPortalPage }))
);
const AdminPortalPage = lazy(() =>
  import('./pages/AdminPortalPage').then((m) => ({ default: m.AdminPortalPage }))
);

const RouteLoadingFallback: React.FC = () => {
  const { t } = useReLoop();
  return <div role="status" className="page-container min-h-[40vh] py-16 text-sm text-charcoal-muted">
    {t.common.loading}
  </div>;
};

function AccountRequired({ children }: { children: React.ReactNode }) {
  const route = useLocation();
  const { firebaseUser, authLoading, lang } = useReLoop();
  if (__RELOOP_FIXTURES__ || firebaseUser?.emailVerified) return children;
  if (authLoading) return <RouteLoadingFallback />;
  const hindi = lang === 'hi';
  return (
    <section className="page-container py-12 space-y-4">
      <h1 className="font-display text-3xl text-forest">
        {isFirebaseConfigured ? (hindi ? 'जारी रखने के लिए साइन इन करें' : 'Sign in to continue') :
          (hindi ? 'खाता सेवाएँ अभी उपलब्ध नहीं हैं' : 'Account services are currently unavailable')}
      </h1>
      {isFirebaseConfigured &&
        <Link className="action-primary" to="/login" state={{ returnTo: route.pathname + route.search }}>
          {hindi ? 'Google से साइन इन करें' : 'Sign in with Google'}
        </Link>}
      <Link className="text-link" to="/marketplace">{hindi ? 'बाज़ार देखें' : 'Browse marketplace'}</Link>
    </section>
  );
}

function Layout() {
  return (
    <AppShell>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Outlet />
      </Suspense>
      <ScrollRestoration />
    </AppShell>
  );
}

const router = createBrowserRouter(createRoutesFromElements(
  <Route element={<Layout />}>
    <Route path="/" element={<HomePage />} />
    <Route path="/services" element={<ServicesPage />} />
    <Route path="/recycle" element={<ServicesPage activeCategory="recycle" />} />
    <Route path="/e-waste" element={<ServicesPage activeCategory="e-waste" />} />
    <Route path="/donate" element={<ServicesPage activeCategory="donate" />} />
    <Route path="/repair" element={<ServicesPage activeCategory="repair" />} />
    <Route path="/exchange" element={<ServicesPage activeCategory="exchange" />} />
    <Route path="/sell-scrap" element={<ServicesPage activeCategory="sell-scrap" />} />

    <Route path="/marketplace" element={<MarketplacePage />} />
    <Route path="/listings/create" element={<AccountRequired><CreateListingPage /></AccountRequired>} />
    <Route path="/listings/:id" element={<ListingDetailPage />} />

    <Route path="/partners" element={<PartnersPage />} />
    <Route path="/partners/apply" element={<PartnersPage defaultApplyOpen />} />
    <Route path="/partners/:id" element={<PartnersPage />} />

    <Route path="/pickup" element={<AccountRequired><PickupSchedulePage /></AccountRequired>} />
    <Route path="/checkout" element={<AccountRequired><PickupSchedulePage /></AccountRequired>} />
    <Route path="/orders" element={<AccountRequired><OrdersPage /></AccountRequired>} />
    <Route path="/orders/:id" element={<AccountRequired><OrderDetailPage /></AccountRequired>} />
    <Route path="/track" element={<AccountRequired><OrdersPage trackMode /></AccountRequired>} />

    <Route path="/dashboard" element={<AccountRequired><DashboardAndImpactPage mode="dashboard" /></AccountRequired>} />
    <Route path="/impact" element={<AccountRequired><DashboardAndImpactPage mode="impact" /></AccountRequired>} />

    <Route path="/notifications" element={<AccountRequired><NotificationsPage /></AccountRequired>} />
    <Route path="/saved" element={<AccountRequired><SavedItemsPage /></AccountRequired>} />

    <Route path="/login" element={<ProfileAndSettingsPage section="login" />} />
    <Route path="/profile" element={<ProfileAndSettingsPage section="profile" />} />
    <Route path="/settings" element={<ProfileAndSettingsPage section="profile" />} />
    <Route
      path="/settings/addresses"
      element={<AccountRequired><ProfileAndSettingsPage section="addresses" /></AccountRequired>}
    />
    <Route
      path="/settings/payouts"
      element={<AccountRequired><ProfileAndSettingsPage section="payouts" /></AccountRequired>}
    />

    <Route path="/collector" element={<CollectorPortalPage />} />
    <Route path="/partner" element={<PartnerPortalPage />} />
    <Route path="/admin" element={<AdminPortalPage />} />

    <Route path="/help" element={<InfoPage page="help" />} />
    <Route path="/about" element={<InfoPage page="about" />} />
    <Route path="/privacy" element={<InfoPage page="privacy" />} />
    <Route path="/terms" element={<InfoPage page="terms" />} />
    <Route path="*" element={<InfoPage page="not_found" />} />
  </Route>
));

export default function App() {
  return (
    <ErrorBoundary>
      <ReLoopProvider>
        <RouterProvider router={router} />
      </ReLoopProvider>
    </ErrorBoundary>
  );
}
