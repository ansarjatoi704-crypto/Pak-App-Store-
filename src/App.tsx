import React, { useEffect, useState, useCallback } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { NotFoundPage } from './components/NotFoundPage';
import { StorefrontPage } from './pages/StorefrontPage';
import { AppDetailsPage } from './pages/AppDetailsPage';
import { AppPrivacyPage } from './pages/AppPrivacyPage';
import { LegalPage } from './pages/LegalPage';
import { DeveloperPortalPage } from './pages/DeveloperPortalPage';
import { StealthAdminPage } from './pages/StealthAdminPage';
import { GoogleSignInModal } from './components/GoogleSignInModal';

const SECRET_ADMIN_PATH = (import.meta.env.VITE_SECRET_ADMIN_PATH || '/ctrl-vault-9921-x7').replace(/\/+$/, '');

function ToastBar() {
  const { toast, clearToast } = useStore();
  if (!toast) return null;
  const colorClass =
    toast.type === 'success'
      ? 'bg-emerald-900 text-white border-emerald-700'
      : toast.type === 'error'
      ? 'bg-rose-900 text-white border-rose-700'
      : 'bg-slate-900 text-white border-slate-700';

  return (
    <div className="fixed bottom-5 end-5 z-[70] max-w-sm">
      <div className={`px-4 py-3 rounded-xl border shadow-lg text-xs font-semibold flex items-center gap-3 ${colorClass}`}>
        <span className="leading-snug">{toast.message}</span>
        <button type="button" onClick={clearToast} className="opacity-75 hover:opacity-100 cursor-pointer shrink-0">
          ×
        </button>
      </div>
    </div>
  );
}

function AppRouter() {
  const { apps } = useStore();
  const [pathname, setPathname] = useState<string>(() => window.location.pathname || '/');
  const [developerFilter, setDeveloperFilter] = useState<string | null>(null);

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setPathname(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';

  // 1. Stealth Secret Admin Panel Route
  if (normalized === SECRET_ADMIN_PATH) {
    return (
      <>
        <StealthAdminPage />
        <GoogleSignInModal />
        <ToastBar />
      </>
    );
  }

  // 2. Strictly return 404 Page Not Found on /admin, /dashboard, /login, and removed billing routes
  const isBlockedPublicProbe = [
    '/admin',
    '/dashboard',
    '/login',
    '/wp-admin',
    '/signin',
    '/purchases',
    '/checkout',
    '/wallet',
  ].includes(normalized.toLowerCase());

  let content: React.ReactNode;

  if (isBlockedPublicProbe) {
    content = <NotFoundPage onNavigate={navigate} />;
  } else if (normalized === '/') {
    content = (
      <StorefrontPage
        developerFilter={developerFilter}
        onClearDeveloperFilter={() => setDeveloperFilter(null)}
        onOpenApp={(slug) => navigate(`/app/${slug}`)}
        onNavigate={navigate}
      />
    );
  } else if (normalized === '/games') {
    content = (
      <StorefrontPage
        initialCategory="Games"
        onOpenApp={(slug) => navigate(`/app/${slug}`)}
        onNavigate={navigate}
      />
    );
  } else if (normalized.startsWith('/app/')) {
    const slug = decodeURIComponent(normalized.slice(5));
    const found = apps.find((a) => a.slug === slug);
    content = found ? (
      <AppDetailsPage
        app={found}
        onBack={() => navigate('/')}
        onOpenPrivacy={(s) => navigate(`/privacy/${s}`)}
        onFilterDeveloper={(dev) => {
          setDeveloperFilter(dev);
          navigate('/');
        }}
      />
    ) : (
      <NotFoundPage onNavigate={navigate} />
    );
  } else if (normalized.startsWith('/privacy/')) {
    const slug = decodeURIComponent(normalized.slice(9));
    const found = apps.find((a) => a.slug === slug);
    content = found ? (
      <AppPrivacyPage app={found} onBack={() => navigate(`/app/${found.slug}`)} />
    ) : (
      <NotFoundPage onNavigate={navigate} />
    );
  } else if (normalized === '/developer') {
    content = <DeveloperPortalPage onNavigate={navigate} />;
  } else if (normalized === '/privacy-policy') {
    content = <LegalPage type="privacy" onBack={() => navigate('/')} />;
  } else if (normalized === '/terms') {
    content = <LegalPage type="terms" onBack={() => navigate('/')} />;
  } else if (normalized === '/ad-policy' || normalized === '/payout-policy') {
    content = <LegalPage type="ads" onBack={() => navigate('/')} />;
  } else {
    content = <NotFoundPage onNavigate={navigate} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar currentPath={normalized} onNavigate={navigate} />
      <main className="flex-1">{content}</main>
      <Footer onNavigate={navigate} />
      <GoogleSignInModal />
      <ToastBar />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppRouter />
    </StoreProvider>
  );
}
