import React from 'react';
import { LogOut } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { COPY } from '../lib/i18n';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export function Navbar({ currentPath, onNavigate }: NavbarProps) {
  const { language, storeSettings, profile, loginWithGoogle, logout } = useStore();
  const t = COPY[language];
  const storeName = language === 'ur' ? storeSettings.storeNameUr : storeSettings.storeNameEn;

  const navItems = [
    { label: t.navExplore, path: '/' },
    { label: t.navGames, path: '/games' },
    { label: t.navDeveloper, path: '/developer' },
  ];

  const isActive = (path: string) => {
    if (path === '/') return currentPath === '/';
    return currentPath.startsWith(path);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="font-display text-lg font-extrabold tracking-tight text-slate-900 hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {storeName}
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          {navItems.map((item) => (
            <button
              key={item.path}
              type="button"
              onClick={() => onNavigate(item.path)}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                isActive(item.path)
                  ? 'border-emerald-700 text-emerald-800'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-2 shrink-0">
          {profile ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('/developer')}
                className="px-3.5 py-2 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[160px] truncate"
              >
                {profile.displayName}
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                aria-label={t.signOut}
                title={t.signOut}
                className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:text-rose-700 hover:border-rose-200 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void loginWithGoogle()}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.signIn}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
