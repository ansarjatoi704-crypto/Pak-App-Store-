import React from 'react';
import { ArrowLeft, Shield, ExternalLink } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { isValidHttpUrl } from '../lib/i18n';
import { AdBannerSlot } from '../components/AdBannerSlot';
import type { StoreApp } from '../types';

interface AppPrivacyPageProps {
  app: StoreApp;
  onBack: () => void;
}

export function AppPrivacyPage({ app, onBack }: AppPrivacyPageProps) {
  const { language, storeSettings } = useStore();
  const storeName = language === 'ur' ? storeSettings.storeNameUr : storeSettings.storeNameEn;

  const declarations = [
    {
      active: app.privacyFlags.collectsEmail,
      en: 'Collects User Email / Account Identifier for authentication and support.',
      ur: 'اکاؤنٹ تصدیق اور سپورٹ کے لیے صارف کا ای میل جمع کرتی ہے۔',
    },
    {
      active: app.privacyFlags.usesCameraOrMic,
      en: 'Requests Camera or Microphone permissions for in-app media features.',
      ur: 'ایپ کے میڈیا فیچرز کے لیے کیمرہ یا مائیکروفون کی اجازت لیتی ہے۔',
    },
    {
      active: app.privacyFlags.usesAds,
      en: 'Displays third-party advertisements (e.g., Google AdMob / Adsterra).',
      ur: 'تھرڈ پارٹی اشتہارات (جیسے ایڈموب یا ایڈسٹیرا) دکھاتی ہے۔',
    },
    {
      active: app.privacyFlags.usesAnalytics,
      en: 'Collects anonymized crash diagnostics and usage analytics to improve stability.',
      ur: 'ایپ کو بہتر بنانے کے لیے گمنام کریش رپورٹس اور اینالیٹکس جمع کرتی ہے۔',
    },
    {
      active: app.privacyFlags.usesLocation,
      en: 'Uses approximate or precise device location (e.g., prayer times or local services).',
      ur: 'مقام کی معلومات استعمال کرتی ہے (جیسے اوقاتِ نماز یا مقامی سہولیات)۔',
    },
    {
      active: app.privacyFlags.sharesThirdParty,
      en: 'Shares limited operational data with trusted third-party processors.',
      ur: 'ضرورت کے تحت محدود ڈیٹا تھرڈ پارٹی سروسز کے ساتھ شیئر کرتی ہے۔',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-emerald-700 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
        <span>{language === 'ur' ? `${app.name} پر واپس جائیں` : `Back to ${app.name}`}</span>
      </button>

      {/* Placement 4: One clean Advertisement banner at the top of /privacy/[app-slug] */}
      <AdBannerSlot slot="privacy" />

      <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-6">
        <div className="flex items-start gap-4 pb-6 border-b border-slate-200">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
            <Shield className="w-6 h-6 text-emerald-700" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-extrabold text-slate-900">
              {language === 'ur'
                ? `${app.name} — پرائیویسی پالیسی`
                : `${app.name} — Privacy Policy`}
            </h1>
            <p className="text-xs text-slate-500">
              {language === 'ur' ? 'ڈویلپر:' : 'Developer:'} <span className="font-semibold text-slate-700">{app.developerName}</span>
              {' · '}
              <span className="font-mono-num">{app.packageName}</span>
              {' · '}
              <span>{storeName}</span>
            </p>
          </div>
        </div>

        {app.privacyMode === 'external_url' && isValidHttpUrl(app.privacyPolicyUrl) ? (
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-6 space-y-3">
            <p className="text-sm text-slate-700">
              {language === 'ur'
                ? 'اس ایپ کے ڈویلپر نے اپنی بیرونی پرائیویسی پالیسی کا لنک فراہم کیا ہے۔'
                : 'The developer of this application hosts their full Privacy Policy at the external link below:'}
            </p>
            <a
              href={app.privacyPolicyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800"
            >
              <span>{app.privacyPolicyUrl}</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        ) : (
          <div className="space-y-6 text-sm text-slate-700 leading-relaxed">
            <p>
              {language === 'ur'
                ? `یہ پرائیویسی پالیسی ${storeName} کے ذریعے "${app.name}" (${app.packageName}) کے لیے خودکار طور پر تیار اور شائع کی گئی ہے۔ اس ایپ کے ڈیٹا استعمال کی مکمل قانونی ذمہ داری ڈویلپر (${app.developerName}) پر عائد ہوتی ہے۔`
                : `This hosted Privacy Policy page is automatically generated on ${storeName} for "${app.name}" (${app.packageName}), published by ${app.developerName}. The developer bears full responsibility for adhering to these declarations and applicable Pakistani cybercrime & data privacy laws.`}
            </p>

            <div>
              <h2 className="font-display text-base font-bold text-slate-900 mb-3">
                {language === 'ur' ? 'اعلان کردہ ڈیٹا اور پرمیشنز' : 'Declared Data & Permissions'}
              </h2>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {declarations.map((item, idx) => (
                  <div key={idx} className="px-4 py-3 flex items-center justify-between gap-4 bg-white">
                    <span className="text-sm text-slate-700">{language === 'ur' ? item.ur : item.en}</span>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        item.active ? 'text-amber-700' : 'text-emerald-700'
                      }`}
                    >
                      {item.active
                        ? language === 'ur'
                          ? 'ہاں / Yes'
                          : 'Yes'
                        : language === 'ur'
                        ? 'نہیں / No'
                        : 'No'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="font-display text-base font-bold text-slate-900 mb-2">
                {language === 'ur' ? 'رابطہ اور ڈیٹا ہٹانے کی درخواست' : 'Contact & Data Deletion'}
              </h2>
              <p>
                {language === 'ur'
                  ? `اگر آپ اپنا ڈیٹا حذف کروانا چاہتے ہیں یا کوئی سوال ہے تو براہ کرم ڈویلپر سے اس ای میل پر رابطہ کریں:`
                  : `To request data deletion or privacy inquiries regarding ${app.name}, contact the developer directly at:`}{' '}
                <span className="font-mono-num font-semibold text-slate-900">
                  {app.privacyFlags.contactEmail || app.developerEmail || 'privacy@pakappstore.pk'}
                </span>
              </p>
            </div>

            <div className="text-xs text-slate-500 pt-4 border-t border-slate-100 font-mono-num">
              Consent Recorded: {app.consentAcceptedAt}
            </div>
          </div>
        )}
      </article>

      <AdBannerSlot slot="bottom" />
    </div>
  );
}
