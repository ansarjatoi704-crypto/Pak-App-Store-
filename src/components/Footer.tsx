import React from 'react';
import { useStore } from '../context/StoreContext';
import { COPY } from '../lib/i18n';

interface FooterProps {
  onNavigate: (path: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { language, setLanguage, storeSettings } = useStore();
  const t = COPY[language];
  const storeName = language === 'ur' ? storeSettings.storeNameUr : storeSettings.storeNameEn;

  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="font-display text-lg font-extrabold text-slate-900">{storeName}</div>
            <p className="text-sm text-slate-600 max-w-md leading-relaxed">
              {language === 'ur' ? storeSettings.taglineUr : storeSettings.taglineEn}
            </p>
            <div className="pt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                  language === 'en'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ur')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                  language === 'ur'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                اردو (RTL)
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">
              {language === 'ur' ? 'ڈائریکٹری' : 'Directory'}
            </h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <button type="button" onClick={() => onNavigate('/')} className="hover:text-emerald-700 cursor-pointer">
                  {t.navExplore}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/games')} className="hover:text-emerald-700 cursor-pointer">
                  {t.navGames}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/developer')} className="hover:text-emerald-700 cursor-pointer">
                  {t.navDeveloper}
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">
              {language === 'ur' ? 'قانونی اور پالیسیاں' : 'Legal & Policies'}
            </h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/privacy-policy')}
                  className="hover:text-emerald-700 cursor-pointer text-start"
                >
                  {t.footerPrivacy}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/terms')}
                  className="hover:text-emerald-700 cursor-pointer text-start"
                >
                  {t.footerTerms}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/ad-policy')}
                  className="hover:text-emerald-700 cursor-pointer text-start"
                >
                  {t.footerAdsPolicy}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            © {new Date().getFullYear()} {storeName}. {t.footerCopyright}
          </span>
          <span>privacy@pakappstore.pk</span>
        </div>
      </div>
    </footer>
  );
}
