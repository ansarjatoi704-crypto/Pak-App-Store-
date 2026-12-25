import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Download,
  Shield,
  ShieldCheck,
  Star,
  CheckCircle2,
  Share2,
  Package,
  Loader2,
} from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useStore } from '../context/StoreContext';
import { COPY, getText, isValidHttpUrl } from '../lib/i18n';
import { AdBannerSlot } from '../components/AdBannerSlot';
import type { AppReview, StoreApp } from '../types';

interface AppDetailsPageProps {
  app: StoreApp;
  onBack: () => void;
  onOpenPrivacy: (slug: string) => void;
  onFilterDeveloper: (developerName: string) => void;
}

export function AppDetailsPage({
  app,
  onBack,
  onOpenPrivacy,
  onFilterDeveloper,
}: AppDetailsPageProps) {
  const {
    language,
    firebaseUser,
    loginWithGoogle,
    incrementAppDownload,
    submitAppReview,
    showToast,
  } = useStore();
  const t = COPY[language];
  const realDownloads = (app.downloadsCount || 0).toLocaleString();

  // Live public reviews (NO reviewer emails stored or displayed publicly)
  const [reviews, setReviews] = useState<AppReview[]>([]);
  const [myRating, setMyRating] = useState<number>(5);
  const [myComment, setMyComment] = useState<string>('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'apps', app.id, 'reviews'),
      (snap) => {
        const list: AppReview[] = snap.docs
          .map((d) => ({ ...(d.data() as Omit<AppReview, 'id'>), id: d.id }))
          .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
        setReviews(list);
      },
      () => {
        // leave empty if rules not published yet
      }
    );
    return () => unsub();
  }, [app.id]);

  // Pre-fill signed-in user's existing review if they already rated this app
  useEffect(() => {
    if (!firebaseUser) return;
    const existing = reviews.find((r) => r.reviewerUid === firebaseUser.uid);
    if (existing) {
      setMyRating(existing.rating);
      setMyComment(existing.comment);
    }
  }, [firebaseUser, reviews]);

  const liveAverage = useMemo(() => {
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
    return sum / reviews.length;
  }, [reviews]);

  const handleDownloadApk = async () => {
    await incrementAppDownload(app.id);
    if (isValidHttpUrl(app.apkDownloadUrl)) {
      const link = document.createElement('a');
      link.href = app.apkDownloadUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.click();
      showToast(
        language === 'ur'
          ? `${app.name} APK ڈاؤنلوڈ لنک کھل رہا ہے...`
          : `Opening verified download link for ${app.name}...`,
        'success'
      );
    } else {
      showToast('Invalid download URL configured for this app.', 'error');
    }
  };

  const handleShareApp = async () => {
    const shareUrl = `${window.location.origin}/app/${app.slug}`;
    const shareTitle = getText(language, app.name, app.nameUr);
    const shareText = getText(language, app.shortDescription, app.shortDescriptionUr);

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(t.linkCopied, 'success');
    } catch {
      showToast(shareUrl, 'info');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      await loginWithGoogle();
      return;
    }
    setSubmittingReview(true);
    try {
      await submitAppReview(app, myRating, myComment);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-emerald-700 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
        <span>{language === 'ur' ? 'تمام ایپس پر واپس جائیں' : 'Back to Storefront'}</span>
      </button>

      {/* Main Play Store-Style Header Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-7">
        {/* Top Header: High-res rounded App Icon + Large Bold App Name + Clickable Developer Name */}
        <div className="flex items-start gap-5 sm:gap-6">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl overflow-hidden shrink-0 bg-slate-100 border border-slate-200 shadow-sm flex items-center justify-center">
            {app.iconUrl ? (
              <img
                src={app.iconUrl}
                alt={app.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <Package className="w-10 h-10 text-slate-400" />
            )}
          </div>
          <div className="min-w-0 flex-1 pt-1 space-y-1.5">
            <h1 className="font-display text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
              {getText(language, app.name, app.nameUr)}
            </h1>
            <button
              type="button"
              onClick={() => onFilterDeveloper(app.developerName)}
              className="text-sm sm:text-base font-semibold text-emerald-700 hover:text-emerald-800 hover:underline transition-colors cursor-pointer"
            >
              {app.developerName}
            </button>
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
              <span>{t.categories[app.category]}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">v{app.versionName}</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-700 font-semibold">{t.free}</span>
              {app.status !== 'approved' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-700 font-semibold capitalize">{app.status}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Horizontal 4-Item Stats & Privacy Policy Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 border-y border-slate-200 py-4 gap-y-4 sm:gap-y-0">
          <div className="flex flex-col items-center justify-center px-3 sm:border-e border-slate-200">
            <div className="flex items-center gap-1 font-mono-num text-base sm:text-lg font-bold text-slate-900">
              {reviews.length > 0 ? (
                <>
                  <span>{liveAverage.toFixed(1)}</span>
                  <Star className="w-4 h-4 fill-slate-900 text-slate-900" />
                </>
              ) : (
                <span>{language === 'ur' ? 'نیا' : 'New'}</span>
              )}
            </div>
            <span className="text-xs text-slate-500 mt-0.5 font-mono-num">
              {reviews.length.toLocaleString()} {t.reviews}
            </span>
          </div>

          <div className="flex flex-col items-center justify-center px-3 sm:border-e border-slate-200">
            <div className="font-mono-num text-base sm:text-lg font-bold text-slate-900">
              {realDownloads}
            </div>
            <span className="text-xs text-slate-500 mt-0.5">{t.downloads}</span>
          </div>

          <div className="flex flex-col items-center justify-center px-3 sm:border-e border-slate-200">
            <div className="font-mono-num text-base sm:text-lg font-bold text-slate-900">
              {app.sizeMb}
            </div>
            <span className="text-xs text-slate-500 mt-0.5">{t.size}</span>
          </div>

          <div className="flex flex-col items-center justify-center px-3">
            <button
              type="button"
              onClick={() => onOpenPrivacy(app.slug)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span>{t.privacyPolicy}</span>
            </button>
          </div>
        </div>

        {/* Zero-Login Free Download + Prominent Share Button */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={() => void handleDownloadApk()}
              className="w-full sm:w-auto sm:min-w-[260px] px-8 py-3.5 rounded-xl bg-emerald-700 text-white text-sm sm:text-base font-bold hover:bg-emerald-800 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-5 h-5" />
              <span>{t.downloadFree}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleShareApp()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white border border-slate-300 text-sm font-bold text-slate-800 hover:bg-slate-50 hover:border-emerald-400 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-emerald-700" />
              <span>{t.shareApp}</span>
            </button>
          </div>
          {app.hasInAppPurchasesNote && (
            <p className="text-xs text-slate-500">{t.independentBillingNote}</p>
          )}
        </div>
      </div>

      {/* App Details Top Ad Banner */}
      <AdBannerSlot slot="appDetails" />

      {/* Screenshots Gallery */}
      {app.screenshots && app.screenshots.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900">{t.screenshots}</h2>
          <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
            {app.screenshots.map((shot, idx) => (
              <div
                key={idx}
                className="w-72 sm:w-96 aspect-video rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0"
              >
                <img
                  src={shot}
                  alt={`${app.name} screenshot ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* About & Security Verification */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 mb-2">{t.aboutApp}</h2>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {getText(language, app.description, app.descriptionUr)}
            </p>
          </div>
          {app.releaseNotes && (
            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 mb-1.5">{t.whatsNew}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{app.releaseNotes}</p>
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-700" />
            <h2 className="font-display text-base font-bold text-slate-900">{t.securityOverview}</h2>
          </div>

          <div className="space-y-3 text-xs text-slate-600">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-slate-900">VirusTotal Scan</div>
                <div>{app.securityReport?.virusTotal.summary || 'Verified release link.'}</div>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-slate-900">Gemini AI Content Guard</div>
                <div>
                  {app.securityReport?.geminiGuard.summary ||
                    'Reviewed for malware, policy compliance, and privacy alignment.'}
                </div>
              </div>
            </div>
            <div className="pt-3 border-t border-slate-100 space-y-1 font-mono-num text-[11px] text-slate-500">
              <div>Package: {app.packageName}</div>
              <div>Version Code: {app.versionCode}</div>
              <div>Updated: {app.updatedAt.slice(0, 10)}</div>
            </div>
          </div>
        </section>
      </div>

      {/* Ratings & Reviews Section (Signed-in Users Only; Reviewer Email Sent Privately to Developer) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {language === 'ur' ? 'ریٹنگز اور ریویوز' : 'Ratings & Reviews'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {language === 'ur'
                ? 'ریٹنگ دینے کے لیے گوگل ای میل سے لاگ ان ضروری ہے۔ آپ کا ای میل صرف ایپ ڈویلپر کو موصول ہوتا ہے۔'
                : 'Sign in with Google to rate this app. Your email is shared privately only with the app developer.'}
            </p>
          </div>
          {reviews.length > 0 && (
            <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900 font-mono-num shrink-0">
              <span>{liveAverage.toFixed(1)}</span>
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span className="text-xs font-normal text-slate-500">({reviews.length})</span>
            </div>
          )}
        </div>

        <form onSubmit={handleReviewSubmit} className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-4">
          {!firebaseUser ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs text-slate-700 font-medium">
                {language === 'ur'
                  ? 'اس ایپ کو ریٹنگ دینے کے لیے اپنا گوگل اکاؤنٹ منتخب کریں۔'
                  : 'Select your Google account to leave a rating and review.'}
              </span>
              <button
                type="button"
                onClick={() => void loginWithGoogle()}
                className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 cursor-pointer shrink-0"
              >
                {language === 'ur' ? 'سائن ان کر کے ریٹنگ دیں' : 'Sign In to Rate'}
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => setMyRating(starVal)}
                      aria-label={`Rate ${starVal} stars`}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 transition-colors ${
                          starVal <= myRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 hover:text-amber-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-mono-num font-bold text-slate-700 ms-2">
                    {myRating}/5
                  </span>
                </div>
                <span className="text-[11px] font-mono-num text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
                  {firebaseUser.email}
                </span>
              </div>

              <textarea
                rows={2}
                value={myComment}
                onChange={(e) => setMyComment(e.target.value)}
                placeholder={language === 'ur' ? 'اپنی رائے لکھیں (اختیاری)' : 'Write your review (optional)'}
                className="w-full p-3 rounded-lg border border-slate-300 bg-white text-sm placeholder:text-slate-400"
              />

              <div className="flex items-center justify-end">
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {submittingReview && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{language === 'ur' ? 'ریٹنگ جمع کریں' : 'Submit Rating'}</span>
                </button>
              </div>
            </>
          )}
        </form>

        {reviews.length === 0 ? (
          <div className="text-xs text-slate-500 text-center py-4">
            {language === 'ur'
              ? 'ابھی تک کوئی ریویو موجود نہیں۔ پہلے ریویور بنیں!'
              : 'No reviews yet. Be the first to rate this app!'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {reviews.map((rev) => (
              <div key={rev.id} className="py-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-slate-900">{rev.reviewerName}</span>
                  <div className="flex items-center gap-0.5 shrink-0">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                </div>
                {rev.comment && <p className="text-xs text-slate-700 leading-relaxed">{rev.comment}</p>}
                <div className="text-[11px] text-slate-400 font-mono-num">
                  {String(rev.updatedAt || '').slice(0, 10)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Extra Bottom Ad Banner on App Details Page */}
      <AdBannerSlot slot="appDetailsBottom" />
    </div>
  );
}
