import { type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Bell, CalendarPlus, Compass, Home, Package, UserRound, WifiOff } from 'lucide-react';
import { useReLoop } from '../context/ReLoopContext';
import { BrandMark } from './BrandMark';
import { PWAInstallButton, useOnlineStatus } from './PWAInstallButton';
import type { UserRole } from '../types/domain';

const servicePaths = ['/services', '/recycle', '/e-waste', '/donate', '/repair', '/exchange', '/sell-scrap'];
const profilePaths = ['/profile', '/login', '/settings', '/dashboard', '/saved'];
const marketplacePaths = ['/marketplace', '/listings'];
const pickupPaths = ['/pickup', '/checkout'];
const orderPaths = ['/orders', '/track'];

export function AppShell({ children }: { children: ReactNode }) {
  const { lang, setLang, t, demoMode, demoPortalRole, effectiveRole, setDemoPortalRole, notifications, authError, clearAuthError } = useReLoop();
  const { pathname } = useLocation();
  const online = useOnlineStatus();
  const unread = notifications.filter((notification) => !notification.read).length;
  const hindi = lang === 'hi';
  const matches = (paths: string[]) => paths.some((path) => pathname === path || pathname.startsWith(path + '/'));
  const desktopLinks = [
    { to: '/', text: t.nav.home, active: pathname === '/' },
    { to: '/services', text: t.nav.services, active: matches(servicePaths) },
    { to: '/marketplace', text: t.nav.explore, active: matches(marketplacePaths) },
    { to: '/pickup', text: t.nav.pickup, active: matches(pickupPaths) },
    { to: '/orders', text: t.nav.orders, active: matches(orderPaths) },
    { to: '/profile', text: hindi ? 'खाता' : 'Account', active: matches(profilePaths) },
  ];
  const mobileLinks = [
    { ...desktopLinks[0], icon: Home },
    { ...desktopLinks[2], text: hindi ? 'खोजें' : 'Explore', active: matches([...marketplacePaths, ...servicePaths, '/partners']), icon: Compass },
    { ...desktopLinks[3], icon: CalendarPlus },
    { ...desktopLinks[4], icon: Package },
    { ...desktopLinks[5], text: t.nav.profile, icon: UserRound },
  ];
  const roleLink = effectiveRole === 'citizen' ? null : '/' + effectiveRole;

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-charcoal">
      <a className="skip-link" href="#main-content">{hindi ? 'मुख्य सामग्री पर जाएँ' : 'Skip to content'}</a>
      <header className="site-header organic-glass">
        <div className="page-container header-layout">
          <Link to="/" className="site-brand">
            <BrandMark className="size-8" />
            <span>ReLoop</span>
          </Link>
          <nav aria-label={hindi ? 'मुख्य नेविगेशन' : 'Primary navigation'} className="desktop-nav">
            {desktopLinks.map(({ to, text, active }) => (
              <Link key={to} to={to} aria-current={active ? 'page' : undefined}>{text}</Link>
            ))}
          </nav>
          <div className="header-actions">
            <button
              type="button"
              className="language-switch"
              onClick={() => setLang(hindi ? 'en' : 'hi')}
              aria-label={hindi ? 'Switch to English' : 'हिन्दी में बदलें'}
            >{hindi ? 'EN' : 'हिन्दी'}</button>
            <NavLink to="/notifications" className="notification-link" aria-label={hindi ? `सूचनाएँ (${unread} अपठित)` : `Notifications (${unread} unread)`}>
              <Bell size={19} aria-hidden="true" />
              {unread > 0 && <span aria-hidden="true" />}
            </NavLink>
          </div>
        </div>
      </header>

      {__RELOOP_FIXTURES__ && demoMode && (
        <div className="demo-strip">
          <div className="page-container demo-layout">
            <p>{hindi ? 'डेमो · उदाहरण वस्तुएँ और पिकअप' : 'Demo mode · Sample listings and collections'}</p>
            <label>
              <span>{hindi ? 'डेमो भूमिका' : 'Demo workspace'}</span>
              <select id="demo-portal-role" aria-label={hindi ? 'डेमो भूमिका' : 'Demo workspace'} value={demoPortalRole} onChange={(event) => setDemoPortalRole(event.target.value as UserRole)}>
                <option value="citizen">{hindi ? 'नागरिक' : 'Citizen'}</option>
                <option value="collector">{hindi ? 'संग्रहकर्ता' : 'Collector'}</option>
                <option value="partner">{hindi ? 'भागीदार' : 'Partner'}</option>
                <option value="admin">{hindi ? 'प्रशासक' : 'Administrator'}</option>
              </select>
            </label>
            {roleLink && <Link to={roleLink} className="underline">{hindi ? 'वर्कस्पेस खोलें' : 'Open workspace'}</Link>}
          </div>
        </div>
      )}
      {!demoMode && roleLink && <div className="page-container"><Link className="text-link" to={roleLink}>{hindi ? 'वर्कस्पेस खोलें' : 'Open workspace'}</Link></div>}
      {!online && <div role="status" className="flex justify-center gap-2 bg-[#695036] text-white px-4 py-2 text-sm"><WifiOff size={16} aria-hidden="true" className="shrink-0" />{t.common.offlineBanner}</div>}
      {authError && (
        <div role="alert" className="page-container flex flex-wrap items-center justify-between gap-2 py-3 text-sm text-red-800">
          <span>{authError.message}</span>
          <button type="button" onClick={clearAuthError} className="underline">{hindi ? 'बंद करें' : 'Dismiss'}</button>
        </div>
      )}

      <main id="main-content" tabIndex={-1} className="flex-1">{children}</main>

      <footer className="site-footer">
        <div className="page-container footer-layout">
          <div>
            <Link to="/" className="site-brand"><BrandMark variant="light" className="size-8" />ReLoop</Link>
            <p className="mt-2 text-sm">{t.brand.region}</p>
            <PWAInstallButton />
          </div>
          <nav aria-label={t.nav.services}>
            <Link to="/services">{t.nav.services}</Link>
            <Link to="/partners">{t.nav.partners}</Link>
            <Link to="/track">{hindi ? 'पिकअप ट्रैक करें' : 'Track a collection'}</Link>
            <Link to="/dashboard">{t.nav.impact}</Link>
          </nav>
          <nav aria-label={t.common.help}>
            <Link to="/help">{t.common.help}</Link>
            <Link to="/about">{t.common.about}</Link>
            <Link to="/privacy">{t.common.privacy}</Link>
            <Link to="/terms">{t.common.terms}</Link>
          </nav>
        </div>
      </footer>
      <nav aria-label={hindi ? 'मोबाइल नेविगेशन' : 'Mobile navigation'} className="mobile-nav organic-glass">
        {mobileLinks.map(({ to, text, active, icon: Icon }) => (
          <Link key={to} to={to} aria-current={active ? 'page' : undefined}>
            <Icon size={20} strokeWidth={1.7} aria-hidden="true" /><span>{text}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
