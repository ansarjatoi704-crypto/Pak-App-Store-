import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { AdBannerSlot } from '../components/AdBannerSlot';

interface LegalPageProps {
  type: 'privacy' | 'terms' | 'ads';
  onBack: () => void;
}

export function LegalPage({ type, onBack }: LegalPageProps) {
  const { language, storeSettings } = useStore();
  const storeName = language === 'ur' ? storeSettings.storeNameUr : storeSettings.storeNameEn;

  const contentMap = {
    privacy: {
      titleEn: `${storeSettings.storeNameEn} — Privacy Policy`,
      titleUr: `${storeSettings.storeNameUr} — پرائیویسی پالیسی`,
      bodyEn: storeSettings.privacyPolicyEn,
      bodyUr: storeSettings.privacyPolicyUr,
    },
    terms: {
      titleEn: 'Terms of Service & Developer Liability Disclaimer',
      titleUr: 'شرائط و ضوابط اور ڈویلپر کی قانونی ذمہ داری',
      bodyEn: storeSettings.termsEn,
      bodyUr: storeSettings.termsUr,
    },
    ads: {
      titleEn: 'Free Directory & Web Advertising Policy',
      titleUr: 'مفت ڈائریکٹری اور ویب اشتہارات کی پالیسی',
      bodyEn: storeSettings.advertisingPolicyEn,
      bodyUr: storeSettings.advertisingPolicyUr,
    },
  };

  const selected = contentMap[type];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-emerald-700 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
        <span>{language === 'ur' ? 'واپس' : 'Back to Store'}</span>
      </button>

      <AdBannerSlot slot="privacy" />

      <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-6">
        <div className="border-b border-slate-200 pb-5">
          <div className="text-xs font-medium text-emerald-700 mb-1">{storeName}</div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            {language === 'ur' ? selected.titleUr : selected.titleEn}
          </h1>
        </div>

        <div className="prose prose-slate max-w-none whitespace-pre-line text-sm sm:text-base leading-relaxed text-slate-700">
          {language === 'ur' ? selected.bodyUr : selected.bodyEn}
        </div>

        <div className="pt-8 border-t border-slate-200 space-y-3" dir={language === 'ur' ? 'ltr' : 'rtl'}>
          <h2 className="font-display text-lg font-bold text-slate-800">
            {language === 'ur' ? selected.titleEn : selected.titleUr}
          </h2>
          <div className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
            {language === 'ur' ? selected.bodyEn : selected.bodyUr}
          </div>
        </div>
      </article>

      <AdBannerSlot slot="bottom" />
    </div>
  );
}
