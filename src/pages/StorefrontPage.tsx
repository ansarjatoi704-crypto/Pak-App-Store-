import React, { useMemo, useState } from 'react';
import { Search, Star, ShieldCheck, ArrowRight, Globe, Package } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { COPY, getText } from '../lib/i18n';
import { HERO_BANNER_IMAGE } from '../data/catalogDefaults';
import { AdBannerSlot } from '../components/AdBannerSlot';
import type { AppCategory, StoreApp } from '../types';

interface StorefrontPageProps {
  initialCategory?: AppCategory;
  developerFilter?: string | null;
  onClearDeveloperFilter?: () => void;
  onOpenApp: (slug: string) => void;
  onNavigate: (path: string) => void;
}

const CATEGORIES: AppCategory[] = ['All', 'Apps', 'Games', 'Social', 'Tools', 'Islamic', 'News'];

function formatRealDownloads(count: number | undefined): string {
  return (count || 0).toLocaleString();
}

export function StorefrontPage({
  initialCategory = 'All',
  developerFilter,
  onClearDeveloperFilter,
  onOpenApp,
  onNavigate,
}: StorefrontPageProps) {
  const { apps, appsLoading, language, setLanguage, storeSettings } = useStore();
  const t = COPY[language];

  const [activeCategory, setActiveCategory] = useState<AppCategory>(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');

  const approvedApps = useMemo(() => apps.filter((a) => a.status === 'approved'), [apps]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return approvedApps.filter((app) => {
      if (developerFilter && app.developerName !== developerFilter) return false;
      if (activeCategory !== 'All' && app.category !== activeCategory) return false;
      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        (app.nameUr && app.nameUr.includes(q)) ||
        app.developerName.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q) ||
        app.packageName.toLowerCase().includes(q)
      );
    });
  }, [approvedApps, activeCategory, searchQuery, developerFilter]);

  const featuredApps = useMemo(
    () => approvedApps.filter((a) => a.featured).slice(0, 4),
    [approvedApps]
  );

  const trendingApps = useMemo(
    () => [...approvedApps].sort((a, b) => (b.downloadsCount || 0) - (a.downloadsCount || 0)).slice(0, 6),
    [approvedApps]
  );

  const firstRowApps = filteredApps.slice(0, 3);
  const remainingApps = filteredApps.slice(3);

  const scrollToCatalog = () => {
    document.getElementById('apps-catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  const renderAppCard = (app: StoreApp) => {
    const realDownloads = formatRealDownloads(app.downloadsCount);
    return (
      <button
        key={app.id}
        type="button"
        onClick={() => onOpenApp(app.slug)}
        className="group text-start bg-white border border-slate-200 rounded-2xl p-4 hover:border-emerald-300 hover:shadow-md transition-all duration-150 flex flex-col gap-4 cursor-pointer"
      >
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-100 shrink-0 border border-slate-100 flex items-center justify-center">
            {app.iconUrl ? (
              <img
                src={app.iconUrl}
                alt={app.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-150"
              />
            ) : (
              <Package className="w-7 h-7 text-slate-400" />
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="font-display text-base font-bold text-slate-900 truncate group-hover:text-emerald-800 transition-colors">
              {getText(language, app.name, app.nameUr)}
            </h3>
            <p className="text-xs font-medium text-emerald-700 truncate">{app.developerName}</p>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono-num">
              {app.reviewsCount > 0 ? (
                <>
                  <span>{app.rating.toFixed(1)}</span>
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                </>
              ) : (
                <span>{language === 'ur' ? 'نیا' : 'New'}</span>
              )}
              <span aria-hidden="true">·</span>
              <span>{app.sizeMb}</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-700 font-semibold">{t.free}</span>
            </div>
          </div>
        </div>
        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
          {getText(language, app.shortDescription, app.shortDescriptionUr)}
        </p>
        <div className="mt-auto pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>{t.categories[app.category]}</span>
          <span className="font-mono-num">
            {realDownloads} {t.downloads}
          </span>
        </div>
      </button>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-10">
      {/* Compact Search + Language Switch Toolbar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full h-11 ps-10 pe-4 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors"
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'ur' : 'en')}
            className="h-11 px-4 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Globe className="w-4 h-4 text-emerald-700" />
            <span>{language === 'en' ? 'اردو (RTL)' : 'English'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/developer')}
            className="h-11 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap cursor-pointer transition-colors"
          >
            {t.publishApp}
          </button>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {CATEGORIES.map((cat) => {
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                active
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              {t.categories[cat]}
            </button>
          );
        })}
        {developerFilter && (
          <button
            type="button"
            onClick={onClearDeveloperFilter}
            className="px-3 py-2 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {developerFilter} ×
          </button>
        )}
      </div>

      {/* Featured Hero Showcase */}
      {!searchQuery && activeCategory === 'All' && !developerFilter && (
        <section className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden bg-white border border-slate-200 items-stretch">
          <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center gap-5">
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
              <ShieldCheck className="w-4 h-4" />
              <span>{language === 'ur' ? storeSettings.storeNameUr : storeSettings.storeNameEn}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight text-balance">
              {t.heroTitle}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
              {t.heroSubtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={scrollToCatalog}
                className="px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors flex items-center gap-2 cursor-pointer"
              >
                <span>{t.browseApps}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/developer')}
                className="px-5 py-2.5 rounded-lg bg-white border border-slate-200 text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {language === 'ur' ? 'ڈویلپر پورٹل' : 'Developer Portal'}
              </button>
            </div>
          </div>
          <div className="lg:col-span-6 relative min-h-[240px] lg:min-h-[340px] bg-slate-100">
            <img
              src={HERO_BANNER_IMAGE}
              alt="Pak App Store featured smartphones"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </section>
      )}

      {/* Placement 1: Home Page Top Banner */}
      <AdBannerSlot slot="top" />

      {/* Featured Releases Section */}
      {!searchQuery && activeCategory === 'All' && !developerFilter && featuredApps.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-slate-900">{t.featuredSection}</h2>
            <span className="text-xs text-slate-500 font-mono-num">{featuredApps.length}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {featuredApps.map(renderAppCard)}
          </div>
        </section>
      )}

      {/* Filtered / All Apps Grid with Placement 2: In-Feed Ad Banner */}
      <section id="apps-catalog" className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-slate-900">
            {developerFilter
              ? `${developerFilter}`
              : activeCategory === 'All'
              ? t.allAppsSection
              : t.categories[activeCategory]}
          </h2>
          <span className="text-xs text-slate-500 font-mono-num">{filteredApps.length}</span>
        </div>

        {appsLoading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            {language === 'ur' ? 'ایپس لوڈ ہو رہی ہیں...' : 'Loading apps...'}
          </div>
        ) : filteredApps.length === 0 ? (
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-4">
              <Package className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-800">
                  {approvedApps.length === 0
                    ? language === 'ur'
                      ? 'ابھی تک کوئی منظور شدہ ایپ موجود نہیں ہے۔'
                      : 'No approved apps have been published yet.'
                    : t.noAppsFound}
                </p>
                {approvedApps.length === 0 && (
                  <p className="text-xs text-slate-500">
                    {language === 'ur'
                      ? 'پہلی ایپ شائع کرنے کے لیے ڈویلپر پورٹل پر جائیں۔'
                      : 'Developers can submit free apps anytime via the Developer Portal.'}
                  </p>
                )}
              </div>
              {approvedApps.length === 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate('/developer')}
                  className="px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 cursor-pointer"
                >
                  {t.publishApp}
                </button>
              )}
            </div>
            <AdBannerSlot slot="inFeed" />
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {firstRowApps.map(renderAppCard)}
            </div>

            {/* Placement 2: Home Page In-Feed Native Banner */}
            <AdBannerSlot slot="inFeed" />

            {remainingApps.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {remainingApps.map(renderAppCard)}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Trending Free Apps Ranked List (only shown when real approved apps exist) */}
      {!searchQuery && activeCategory === 'All' && !developerFilter && trendingApps.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900">{t.trendingSection}</h2>
          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
            {trendingApps.map((app, index) => (
              <button
                key={app.id}
                type="button"
                onClick={() => onOpenApp(app.slug)}
                className="w-full px-5 py-4 flex items-center gap-4 hover:bg-slate-50 transition-colors text-start cursor-pointer"
              >
                <span className="font-mono-num text-sm font-semibold text-slate-400 w-5 shrink-0">
                  {index + 1}
                </span>
                {app.iconUrl ? (
                  <img
                    src={app.iconUrl}
                    alt={app.name}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-100"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                    <Package className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-sm text-slate-900 truncate">
                    {getText(language, app.name, app.nameUr)}
                  </div>
                  <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                    <span>{app.developerName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{t.categories[app.category]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      {formatRealDownloads(app.downloadsCount)} {t.downloads}
                    </span>
                  </div>
                </div>
                <span className="text-xs font-semibold text-emerald-700 shrink-0">{t.free}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Placement 3: Home Page Bottom Banner (isolated unsandboxed frame) */}
      <AdBannerSlot slot="bottom" />
    </div>
  );
}
