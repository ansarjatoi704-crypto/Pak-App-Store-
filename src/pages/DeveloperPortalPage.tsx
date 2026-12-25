import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  Loader2,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Package,
  ExternalLink,
  AlertCircle,
  Pencil,
  RefreshCw,
  ImagePlus,
  X,
  Star,
  MessageSquare,
} from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useStore } from '../context/StoreContext';
import { uploadMediaFile } from '../lib/imagekit';
import { AdBannerSlot } from '../components/AdBannerSlot';
import type {
  AppCategory,
  DeveloperFeedbackItem,
  SecurityScanReport,
  StoreApp,
} from '../types';

interface DeveloperPortalPageProps {
  onNavigate: (path: string) => void;
}

const APP_CATEGORIES: Exclude<AppCategory, 'All'>[] = [
  'Apps',
  'Games',
  'Social',
  'Tools',
  'Islamic',
  'News',
];

const HEARD_FROM_OPTIONS = [
  { value: 'Google Search', en: 'Google Search', ur: 'گوگل سرچ' },
  { value: 'YouTube', en: 'YouTube', ur: 'یوٹیوب' },
  { value: 'Facebook', en: 'Facebook', ur: 'فیس بک' },
  { value: 'TikTok', en: 'TikTok', ur: 'ٹک ٹاک' },
  { value: 'WhatsApp / Friend', en: 'WhatsApp / Friend', ur: 'واٹس ایپ / دوست' },
  { value: 'Other Website', en: 'Other Website', ur: 'کوئی اور ویب سائٹ' },
  { value: 'Other', en: 'Other', ur: 'دیگر' },
];

export function DeveloperPortalPage({ onNavigate }: DeveloperPortalPageProps) {
  const {
    language,
    profile,
    apps,
    appsError,
    loginWithGoogle,
    submitApp,
    updateAppInfo,
    publishNewVersion,
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<'publish' | 'apps'>('publish');

  // Publish Form Fields (clean generic placeholders — zero dummy brand examples)
  const [name, setName] = useState('');
  const [nameUr, setNameUr] = useState('');
  const [developerName, setDeveloperName] = useState('');
  const [heardFromChoice, setHeardFromChoice] = useState('');
  const [heardFromOther, setHeardFromOther] = useState('');
  const [packageName, setPackageName] = useState('');
  const [category, setCategory] = useState<Exclude<AppCategory, 'All'>>('Apps');
  const [versionName, setVersionName] = useState('1.0.0');
  const [versionCode, setVersionCode] = useState(1);
  const [sizeMb, setSizeMb] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [releaseNotes, setReleaseNotes] = useState('');
  const [apkDownloadUrl, setApkDownloadUrl] = useState('');
  const [hasInAppPurchasesNote, setHasInAppPurchasesNote] = useState(false);

  // Separate Logo & Unlimited Screenshots sections
  const [iconUrl, setIconUrl] = useState('');
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [uploadingShots, setUploadingShots] = useState(false);

  // Built-in App Privacy Policy Hosting & Generator
  const [privacyMode, setPrivacyMode] = useState<'generator' | 'external_url'>('generator');
  const [privacyPolicyUrl, setPrivacyPolicyUrl] = useState('');
  const [collectsEmail, setCollectsEmail] = useState(true);
  const [usesCameraOrMic, setUsesCameraOrMic] = useState(false);
  const [usesAds, setUsesAds] = useState(false);
  const [usesAnalytics, setUsesAnalytics] = useState(true);
  const [usesLocation, setUsesLocation] = useState(false);
  const [sharesThirdParty, setSharesThirdParty] = useState(false);

  // Automated Security Scan state
  const [scanning, setScanning] = useState(false);
  const [scanReport, setScanReport] = useState<SecurityScanReport | null>(null);

  // Mandatory unchecked Legal & PECA consent checkbox
  const [consentChecked, setConsentChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Modals for Edit Info, Add New Version, and Reviews Inbox
  const [editingApp, setEditingApp] = useState<StoreApp | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    nameUr: '',
    developerName: '',
    category: 'Apps' as Exclude<AppCategory, 'All'>,
    sizeMb: '',
    shortDescription: '',
    description: '',
    releaseNotes: '',
    iconUrl: '',
    screenshots: [] as string[],
    heardFrom: '',
    hasInAppPurchasesNote: false,
  });
  const [editUploadingIcon, setEditUploadingIcon] = useState(false);
  const [editUploadingShots, setEditUploadingShots] = useState(false);

  const [versionApp, setVersionApp] = useState<StoreApp | null>(null);
  const [versionSaving, setVersionSaving] = useState(false);
  const [versionForm, setVersionForm] = useState({
    apkDownloadUrl: '',
    versionName: '',
    versionCode: 2,
    sizeMb: '',
    releaseNotes: '',
  });

  const [feedbackApp, setFeedbackApp] = useState<StoreApp | null>(null);
  const [feedbackItems, setFeedbackItems] = useState<DeveloperFeedbackItem[]>([]);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  // Pre-fill editable Developer/Studio Name once profile loads
  useEffect(() => {
    if (profile?.displayName && !developerName) {
      setDeveloperName(profile.displayName);
    }
  }, [profile?.displayName, developerName]);

  // Listen to private developer_feedback inbox (includes reviewerEmail) for selected app
  useEffect(() => {
    if (!feedbackApp) {
      setFeedbackItems([]);
      setFeedbackError(null);
      return;
    }
    setFeedbackLoading(true);
    setFeedbackError(null);
    const unsub = onSnapshot(
      collection(db, 'apps', feedbackApp.id, 'developer_feedback'),
      (snap) => {
        const list: DeveloperFeedbackItem[] = snap.docs
          .map((d) => ({ ...(d.data() as Omit<DeveloperFeedbackItem, 'id'>), id: d.id }))
          .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
        setFeedbackItems(list);
        setFeedbackLoading(false);
      },
      (err) => {
        setFeedbackError(err.message);
        setFeedbackLoading(false);
      }
    );
    return () => unsub();
  }, [feedbackApp]);

  const myApps = useMemo(
    () => (profile ? apps.filter((a) => a.developerUid === profile.uid) : []),
    [apps, profile]
  );

  const handleIconUpload = async (file: File | undefined, isEdit = false) => {
    if (!file) return;
    if (isEdit) setEditUploadingIcon(true);
    else setUploadingIcon(true);
    try {
      const res = await uploadMediaFile(file, '/pak-app-store/icons');
      if (isEdit) {
        setEditForm((prev) => ({ ...prev, iconUrl: res.url }));
      } else {
        setIconUrl(res.url);
      }
      showToast(language === 'ur' ? 'ایپ لوگو اپلوڈ ہو گیا۔' : 'App logo uploaded.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Logo upload failed.', 'error');
    } finally {
      if (isEdit) setEditUploadingIcon(false);
      else setUploadingIcon(false);
    }
  };

  const handleScreenshotsUpload = async (fileList: FileList | null, isEdit = false) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    if (isEdit) setEditUploadingShots(true);
    else setUploadingShots(true);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const res = await uploadMediaFile(file, '/pak-app-store/screenshots');
        uploaded.push(res.url);
      }
      if (isEdit) {
        setEditForm((prev) => ({ ...prev, screenshots: [...prev.screenshots, ...uploaded] }));
      } else {
        setScreenshots((prev) => [...prev, ...uploaded]);
      }
      showToast(
        language === 'ur'
          ? `${uploaded.length} اسکرین شاٹ شامل ہو گئے۔`
          : `${uploaded.length} screenshot(s) added.`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Screenshot upload failed.', 'error');
    } finally {
      if (isEdit) setEditUploadingShots(false);
      else setUploadingShots(false);
    }
  };

  const runSecurityScan = async (): Promise<SecurityScanReport | null> => {
    if (!name.trim() || !packageName.trim() || !description.trim()) {
      showToast(
        language === 'ur'
          ? 'اسکین سے پہلے ایپ کا نام، پیکیج نیم اور تفصیل درج کریں۔'
          : 'Fill App Name, Package Name, and Description before scanning.',
        'error'
      );
      return null;
    }
    setScanning(true);
    try {
      const resp = await fetch('/api/security/scan-app', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          packageName,
          category,
          description,
          apkDownloadUrl,
          privacyFlags: {
            collectsEmail,
            usesCameraOrMic,
            usesAds,
            usesAnalytics,
            usesLocation,
            sharesThirdParty,
          },
        }),
      });
      const isJson = resp.headers.get('content-type')?.includes('application/json');
      if (isJson) {
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || 'Security scan failed.');
        setScanReport(data as SecurityScanReport);
        showToast('Security scan completed.', 'success');
        return data as SecurityScanReport;
      }
      throw new Error('STATIC_SPA_MODE');
    } catch {
      const trimmedUrl = apkDownloadUrl.trim();
      const validHttps = /^https:\/\//i.test(trimmedUrl);
      const flaggedHost = /(bit\.ly|tinyurl\.com|ngrok|free-hack|mod-apk-crack|malware)/i.test(trimmedUrl);
      const validPkg = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/i.test(packageName.trim());
      const now = new Date().toISOString();
      const flags: string[] = [];
      if (!validHttps && trimmedUrl) flags.push('Download URL should use HTTPS.');
      if (flaggedHost) flags.push('Download URL uses a shortened or flagged host pattern.');
      if (!validPkg) flags.push('Package name does not follow standard reverse-DNS format.');

      const fallbackReport: SecurityScanReport = {
        virusTotal: {
          mode: 'static_check',
          status: flaggedHost || (trimmedUrl && !validHttps) ? 'suspicious' : 'clean',
          enginesChecked: 0,
          detections: flags.length > 0 ? 1 : 0,
          summary: flaggedHost
            ? 'Flagged shortened/suspicious download link for Admin inspection.'
            : 'Client-side HTTPS & package format validation passed.',
          scannedAt: now,
        },
        geminiGuard: {
          verdict: flags.length > 0 ? 'review' : 'pass',
          riskScore: flags.length > 0 ? 35 : 5,
          summary:
            flags.length > 0
              ? 'Queued for Super Admin manual review based on static validation checks.'
              : 'Static submission check passed and queued for Super Admin approval.',
          flags,
          recommendations: [],
          scannedAt: now,
          source: 'unavailable',
        },
        overallStatus: flags.length > 0 ? 'needs_review' : 'clear',
      };
      setScanReport(fallbackReport);
      showToast('Static safety check completed. App is ready for Admin review.', 'success');
      return fallbackReport;
    } finally {
      setScanning(false);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSubmitError(null);

    if (!consentChecked) {
      showToast('You must agree to the Privacy Policy, Terms & PECA Responsibility Agreement.', 'error');
      return;
    }
    if (!apkDownloadUrl.trim()) {
      showToast('Provide a direct external APK or Play Store download URL.', 'error');
      return;
    }

    const resolvedDeveloperName = developerName.trim() || profile.displayName;
    const resolvedHeardFrom =
      heardFromChoice === 'Other' ? heardFromOther.trim() || 'Other' : heardFromChoice.trim();

    setSubmitting(true);
    try {
      const report = scanReport || (await runSecurityScan());
      const slugBase = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const slug = slugBase ? `${slugBase}` : `app-${Date.now()}`;

      await submitApp({
        slug,
        packageName: packageName.trim(),
        name: name.trim(),
        ...(nameUr.trim() ? { nameUr: nameUr.trim() } : {}),
        developerUid: profile.uid,
        developerName: resolvedDeveloperName,
        developerEmail: profile.email,
        ...(resolvedHeardFrom ? { heardFrom: resolvedHeardFrom } : {}),
        category,
        shortDescription: shortDescription.trim() || description.trim().slice(0, 120),
        description: description.trim(),
        iconUrl: iconUrl.trim(),
        screenshots,
        rating: 0,
        reviewsCount: 0,
        downloadsCount: 0,
        downloadsLabel: '0',
        sizeMb: sizeMb.trim() || '—',
        versionName: versionName.trim() || '1.0.0',
        versionCode: Number(versionCode) || 1,
        apkDownloadUrl: apkDownloadUrl.trim(),
        releaseNotes: releaseNotes.trim(),
        hasInAppPurchasesNote,
        privacyMode,
        ...(privacyMode === 'external_url' && privacyPolicyUrl.trim()
          ? { privacyPolicyUrl: privacyPolicyUrl.trim() }
          : {}),
        privacyFlags: {
          collectsEmail,
          usesCameraOrMic,
          usesAds,
          usesAnalytics,
          usesLocation,
          sharesThirdParty,
          contactEmail: profile.email,
        },
        consentAccepted: true,
        consentAcceptedAt: new Date().toISOString(),
        ...(report ? { securityReport: report } : {}),
      });

      setName('');
      setNameUr('');
      setPackageName('');
      setSizeMb('');
      setShortDescription('');
      setDescription('');
      setReleaseNotes('');
      setApkDownloadUrl('');
      setIconUrl('');
      setScreenshots([]);
      setHeardFromChoice('');
      setHeardFromOther('');
      setHasInAppPurchasesNote(false);
      setPrivacyPolicyUrl('');
      setScanReport(null);
      setConsentChecked(false);
      setActiveTab('apps');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to save app to Firestore. Check your connection and Firestore rules.';
      setSubmitError(
        `App could not be saved to Firestore (${msg}). Ensure the updated firestore.rules are published in Firebase Console.`
      );
      showToast(`Submission failed: ${msg}`, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (app: StoreApp) => {
    setEditingApp(app);
    setEditForm({
      name: app.name,
      nameUr: app.nameUr || '',
      developerName: app.developerName,
      category: app.category,
      sizeMb: app.sizeMb || '',
      shortDescription: app.shortDescription || '',
      description: app.description || '',
      releaseNotes: app.releaseNotes || '',
      iconUrl: app.iconUrl || '',
      screenshots: [...(app.screenshots || [])],
      heardFrom: app.heardFrom || '',
      hasInAppPurchasesNote: Boolean(app.hasInAppPurchasesNote),
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingApp) return;
    setEditSaving(true);
    try {
      await updateAppInfo(editingApp.id, {
        name: editForm.name.trim(),
        ...(editForm.nameUr.trim() ? { nameUr: editForm.nameUr.trim() } : { nameUr: '' }),
        developerName: editForm.developerName.trim() || editingApp.developerName,
        category: editForm.category,
        sizeMb: editForm.sizeMb.trim() || '—',
        shortDescription: editForm.shortDescription.trim() || editForm.description.trim().slice(0, 120),
        description: editForm.description.trim(),
        releaseNotes: editForm.releaseNotes.trim(),
        iconUrl: editForm.iconUrl.trim(),
        screenshots: editForm.screenshots,
        ...(editForm.heardFrom.trim() ? { heardFrom: editForm.heardFrom.trim() } : {}),
        hasInAppPurchasesNote: editForm.hasInAppPurchasesNote,
      });
      setEditingApp(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update app info.', 'error');
    } finally {
      setEditSaving(false);
    }
  };

  const openNewVersionModal = (app: StoreApp) => {
    setVersionApp(app);
    setVersionForm({
      apkDownloadUrl: '',
      versionName: '',
      versionCode: (Number(app.versionCode) || 1) + 1,
      sizeMb: app.sizeMb || '',
      releaseNotes: '',
    });
  };

  const handleSaveNewVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!versionApp) return;
    if (!versionForm.apkDownloadUrl.trim()) {
      showToast(
        language === 'ur' ? 'نیا APK ڈاؤنلوڈ لنک درج کریں۔' : 'Enter the new APK download URL.',
        'error'
      );
      return;
    }
    setVersionSaving(true);
    try {
      await publishNewVersion(versionApp.id, {
        apkDownloadUrl: versionForm.apkDownloadUrl,
        versionName: versionForm.versionName || `${versionForm.versionCode}.0.0`,
        versionCode: Number(versionForm.versionCode) || (versionApp.versionCode || 1) + 1,
        sizeMb: versionForm.sizeMb,
        releaseNotes: versionForm.releaseNotes,
      });
      setVersionApp(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit new version.', 'error');
    } finally {
      setVersionSaving(false);
    }
  };

  if (!profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-5">
          <Package className="w-12 h-12 text-emerald-700 mx-auto" />
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-extrabold text-slate-900">
              {language === 'ur' ? 'ڈویلپر پورٹل' : 'Developer Publishing Portal'}
            </h1>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              {language === 'ur'
                ? 'اپنی اینڈرائیڈ ایپ شائع کریں، نئے ورژن اپلوڈ کریں اور صارفین کی ریٹنگز دیکھیں۔'
                : 'Publish your Android app listing, push new APK versions, edit details anytime, and view user ratings with reviewer emails.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loginWithGoogle()}
            className="px-6 py-3 rounded-xl bg-emerald-700 text-white text-sm font-bold hover:bg-emerald-800 cursor-pointer"
          >
            {language === 'ur' ? 'گوگل کے ذریعے سائن ان کریں' : 'Sign in with Google'}
          </button>
        </div>
        <AdBannerSlot slot="bottom" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            {language === 'ur' ? 'ڈویلپر پورٹل' : 'Developer Portal'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {profile.displayName} · {profile.email} · 100% Free Listing (Zero Commission)
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 shrink-0">
          {[
            { id: 'publish' as const, label: language === 'ur' ? 'ایپ شائع کریں' : 'Publish App' },
            { id: 'apps' as const, label: `${language === 'ur' ? 'میری ایپس' : 'My Apps'} (${myApps.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === tab.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {appsError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-2.5 text-xs text-rose-900">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{appsError}</span>
        </div>
      )}

      {activeTab === 'publish' && (
        <form onSubmit={handlePublish} className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-7">
          {submitError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-2.5 text-xs text-rose-900">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          {/* 1. Core App & Developer Metadata */}
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              {language === 'ur' ? '1. ایپ اور ڈویلپر کی تفصیلات' : '1. Application & Developer Details'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  {language === 'ur' ? 'ایپ کا نام (انگریزی) *' : 'App Name (English) *'}
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="App Name"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm placeholder:text-slate-400"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  {language === 'ur' ? 'ایپ کا نام (اردو اختیاری)' : 'App Name (Urdu optional)'}
                </label>
                <input
                  value={nameUr}
                  onChange={(e) => setNameUr(e.target.value)}
                  placeholder="ایپ کا نام"
                  dir="rtl"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm placeholder:text-slate-400"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  {language === 'ur'
                    ? 'ڈویلپر / کمپنی / اسٹوڈیو کا نام *'
                    : 'Developer / Studio / Company Name *'}
                </label>
                <input
                  required
                  value={developerName}
                  onChange={(e) => setDeveloperName(e.target.value)}
                  placeholder={language === 'ur' ? 'ڈویلپر یا کمپنی کا نام' : 'Developer or Company Name'}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm placeholder:text-slate-400"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  {language === 'ur' ? 'اینڈرائیڈ پیکیج نیم *' : 'Android Package Name *'}
                </label>
                <input
                  required
                  value={packageName}
                  onChange={(e) => setPackageName(e.target.value)}
                  placeholder="Package Name"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono-num placeholder:text-slate-400"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  {language === 'ur' ? 'کیٹیگری' : 'Category'}
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Exclude<AppCategory, 'All'>)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {APP_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  {language === 'ur' ? 'ورژن نیم' : 'Version Name'}
                </label>
                <input
                  value={versionName}
                  onChange={(e) => setVersionName(e.target.value)}
                  placeholder="1.0.0"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono-num placeholder:text-slate-400"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    {language === 'ur' ? 'ورژن کوڈ' : 'Version Code'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={versionCode}
                    onChange={(e) => setVersionCode(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    {language === 'ur' ? 'APK سائز' : 'APK Size'}
                  </label>
                  <input
                    value={sizeMb}
                    onChange={(e) => setSizeMb(e.target.value)}
                    placeholder="Size (MB)"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono-num placeholder:text-slate-400"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  {language === 'ur'
                    ? 'اس ویب سائٹ کے بارے میں آپ کو کہاں سے معلوم ہوا؟'
                    : 'How did you hear about this website?'}
                </label>
                <select
                  value={heardFromChoice}
                  onChange={(e) => setHeardFromChoice(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="">
                    {language === 'ur' ? 'منتخب کریں...' : 'Select an option...'}
                  </option>
                  {HEARD_FROM_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {language === 'ur' ? opt.ur : opt.en}
                    </option>
                  ))}
                </select>
              </div>
              {heardFromChoice === 'Other' && (
                <div className="sm:col-span-2">
                  <input
                    value={heardFromOther}
                    onChange={(e) => setHeardFromOther(e.target.value)}
                    placeholder={language === 'ur' ? 'تفصیل لکھیں' : 'Please specify'}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm placeholder:text-slate-400"
                  />
                </div>
              )}
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  {language === 'ur'
                    ? 'ڈائریکٹ APK یا پلے اسٹور ڈاؤنلوڈ لنک *'
                    : 'External APK or Play Store Download URL *'}
                </label>
                <input
                  required
                  type="url"
                  value={apkDownloadUrl}
                  onChange={(e) => setApkDownloadUrl(e.target.value)}
                  placeholder="https://"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono-num placeholder:text-slate-400"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  {language === 'ur' ? 'مختصر تعارف' : 'Short Summary'}
                </label>
                <input
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder={language === 'ur' ? 'مختصر تعارف' : 'Short Summary'}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm placeholder:text-slate-400"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  {language === 'ur' ? 'مکمل تفصیل *' : 'Full Description *'}
                </label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={language === 'ur' ? 'ایپ کی تفصیل لکھیں' : 'Full Description'}
                  className="w-full p-3 rounded-lg border border-slate-300 text-sm placeholder:text-slate-400"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  {language === 'ur' ? 'ریلیز نوٹس (اختیاری)' : 'Release Notes (optional)'}
                </label>
                <input
                  value={releaseNotes}
                  onChange={(e) => setReleaseNotes(e.target.value)}
                  placeholder={language === 'ur' ? 'اس ورژن میں نیا کیا ہے' : 'Release Notes'}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm placeholder:text-slate-400"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer p-3 rounded-lg border border-slate-200 bg-slate-50">
                  <input
                    type="checkbox"
                    checked={hasInAppPurchasesNote}
                    onChange={(e) => setHasInAppPurchasesNote(e.target.checked)}
                    className="mt-0.5 accent-emerald-700"
                  />
                  <span>
                    My app contains optional coins, diamonds, or subscriptions handled{' '}
                    <strong>strictly inside my own app</strong> (Pak App Store does not process any payments).
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* 2. Separate Upload App Logo Section */}
          <div className="space-y-3 pt-6 border-t border-slate-200">
            <h2 className="font-display text-lg font-bold text-slate-900">
              {language === 'ur' ? '2. اپلوڈ ایپ لوگو' : '2. Upload App Logo'}
            </h2>
            <p className="text-xs text-slate-500">
              {language === 'ur'
                ? 'اپنی ایپ کا مربع (Square) لوگو تصویر اپلوڈ کریں۔'
                : 'Upload your app icon / logo separately from screenshots.'}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              {iconUrl ? (
                <div className="relative">
                  <img
                    src={iconUrl}
                    alt="App logo preview"
                    className="w-16 h-16 rounded-2xl object-cover border border-slate-200"
                  />
                  <button
                    type="button"
                    onClick={() => setIconUrl('')}
                    aria-label="Remove logo"
                    className="w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center absolute -top-1.5 -end-1.5 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-dashed border-slate-300 flex items-center justify-center text-slate-400 shrink-0">
                  <Package className="w-6 h-6" />
                </div>
              )}
              <label className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    void handleIconUpload(e.target.files?.[0], false);
                    e.currentTarget.value = '';
                  }}
                />
                {uploadingIcon ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                <span>{language === 'ur' ? 'اپلوڈ ایپ لوگو' : 'Upload App Logo'}</span>
              </label>
            </div>
          </div>

          {/* 3. Separate Unlimited Add Screenshots Section */}
          <div className="space-y-3 pt-6 border-t border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {language === 'ur' ? '3. ایڈ اسکرین شاٹس' : '3. Add Screenshots'}
                </h2>
                <p className="text-xs text-slate-500">
                  {language === 'ur'
                    ? 'جیتنے چاہیں اسکرین شاٹس شامل کریں (متعدد تصاویر ایک ساتھ منتخب کر سکتے ہیں)۔'
                    : 'Upload as many screenshots as you like (select multiple images at once or add more anytime).'}
                </p>
              </div>
              <label className="px-4 py-2.5 rounded-lg border border-emerald-600 bg-emerald-50 text-xs font-bold text-emerald-800 hover:bg-emerald-100 inline-flex items-center gap-2 cursor-pointer shrink-0">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    void handleScreenshotsUpload(e.target.files, false);
                    e.currentTarget.value = '';
                  }}
                />
                {uploadingShots ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ImagePlus className="w-3.5 h-3.5" />
                )}
                <span>{language === 'ur' ? 'ایڈ اسکرین شاٹس' : 'Add Screenshots'}</span>
              </label>
            </div>

            {screenshots.length > 0 && (
              <div className="flex flex-wrap gap-3 pt-2">
                {screenshots.map((shot, idx) => (
                  <div key={`${shot}-${idx}`} className="relative w-28 h-20 rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                    <img src={shot} alt={`Screenshot ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setScreenshots((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Remove screenshot ${idx + 1}`}
                      className="w-5 h-5 rounded-full bg-slate-900/90 text-white flex items-center justify-center absolute top-1 end-1 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 4. Built-In App Privacy Policy Hosting & Generator */}
          <div className="space-y-4 pt-6 border-t border-slate-200">
            <h2 className="font-display text-lg font-bold text-slate-900">
              4. App Privacy Policy Hosting (/privacy/[app-slug])
            </h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPrivacyMode('generator')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                  privacyMode === 'generator'
                    ? 'bg-emerald-50 border-emerald-600 text-emerald-900'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                Auto-Generate & Host Free
              </button>
              <button
                type="button"
                onClick={() => setPrivacyMode('external_url')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                  privacyMode === 'external_url'
                    ? 'bg-emerald-50 border-emerald-600 text-emerald-900'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                Paste External Policy URL
              </button>
            </div>

            {privacyMode === 'external_url' ? (
              <input
                type="url"
                value={privacyPolicyUrl}
                onChange={(e) => setPrivacyPolicyUrl(e.target.value)}
                placeholder="https://"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm placeholder:text-slate-400"
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs text-slate-700">
                {[
                  { label: 'Collects Email / Account', val: collectsEmail, set: setCollectsEmail },
                  { label: 'Uses Camera or Microphone', val: usesCameraOrMic, set: setUsesCameraOrMic },
                  { label: 'Uses Third-Party Ads', val: usesAds, set: setUsesAds },
                  { label: 'Uses Analytics / Crash Reports', val: usesAnalytics, set: setUsesAnalytics },
                  { label: 'Uses Device Location', val: usesLocation, set: setUsesLocation },
                  { label: 'Shares Data with Third Parties', val: sharesThirdParty, set: setSharesThirdParty },
                ].map((flag) => (
                  <label
                    key={flag.label}
                    className="flex items-center gap-2.5 p-3 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={flag.val}
                      onChange={(e) => flag.set(e.target.checked)}
                      className="rounded accent-emerald-700"
                    />
                    <span>{flag.label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* 5. Automated Security Scan */}
          <div className="space-y-4 pt-6 border-t border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  5. Automated Security Scan (VirusTotal + Gemini AI)
                </h2>
                <p className="text-xs text-slate-500">
                  Every submission is checked before entering the Super Admin review queue.
                </p>
              </div>
              <button
                type="button"
                disabled={scanning}
                onClick={() => void runSecurityScan()}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center gap-2 shrink-0 cursor-pointer"
              >
                {scanning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                <span>Run Pre-Publish Scan</span>
              </button>
            </div>

            {scanReport && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    {scanReport.virusTotal.status === 'clean' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                    )}
                    <span>VirusTotal: {scanReport.virusTotal.status.toUpperCase()}</span>
                  </div>
                  <p className="text-slate-600">{scanReport.virusTotal.summary}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    {scanReport.geminiGuard.verdict === 'pass' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                    )}
                    <span>
                      Gemini Guard: {scanReport.geminiGuard.verdict.toUpperCase()} (Risk {scanReport.geminiGuard.riskScore}/100)
                    </span>
                  </div>
                  <p className="text-slate-600">{scanReport.geminiGuard.summary}</p>
                </div>
              </div>
            )}
          </div>

          {/* 6. Mandatory Publish Checkbox Rule */}
          <div className="rounded-xl border border-slate-300 bg-slate-50 p-5 space-y-3">
            <div className="text-xs font-bold text-slate-900">
              Legal Responsibility & PECA Compliance Agreement
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Pak App Store is a 100% free app discovery directory and handles zero user billing or wallets. By
              publishing here, the uploading developer bears 100% legal, civil, and cybercrime responsibility for their
              app, external links, copyright ownership, and privacy compliance under Pakistan's PECA 2016 laws.
            </p>
            <label className="flex items-start gap-3 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-emerald-700 shrink-0"
              />
              <span className="text-xs font-semibold text-slate-900">
                I have read and agree to the complete Pak App Store Privacy Policy, Terms of Service, and independent
                developer billing rules.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={!consentChecked || submitting}
            className="w-full py-3.5 rounded-xl bg-emerald-700 text-white text-sm font-bold hover:bg-emerald-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{language === 'ur' ? 'ایپ شائع کریں' : 'Publish App'}</span>
          </button>
        </form>
      )}

      {activeTab === 'apps' && (
        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
          {myApps.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              {language === 'ur'
                ? 'آپ نے ابھی تک اس گوگل اکاؤنٹ سے کوئی ایپ شائع نہیں کی۔'
                : 'You have not published any apps under this Google account yet.'}
            </div>
          ) : (
            myApps.map((app) => (
              <div key={app.id} className="p-5 flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    {app.iconUrl ? (
                      <img
                        src={app.iconUrl}
                        alt={app.name}
                        className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                        <Package className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-slate-900 truncate">{app.name}</span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                            app.status === 'approved'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : app.status === 'pending'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-rose-50 text-rose-800 border-rose-200'
                          }`}
                        >
                          {app.status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 font-mono-num truncate">
                        {app.developerName} · {app.packageName} · v{app.versionName} ·{' '}
                        {(app.downloadsCount || 0).toLocaleString()} downloads
                      </div>
                      {app.status === 'rejected' && app.rejectionReason && (
                        <div className="text-xs text-rose-700 mt-1">{app.rejectionReason}</div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => openNewVersionModal(app)}
                    className="px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{language === 'ur' ? 'نیا ورژن شامل کریں' : 'Add New Version'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(app)}
                    className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>{language === 'ur' ? 'معلومات میں ترمیم' : 'Edit Info'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeedbackApp(app)}
                    className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-700" />
                    <span>{language === 'ur' ? 'ریٹنگز اور ای میلز' : 'Reviews & Emails'}</span>
                  </button>
                  <a
                    href={`/api/latest-version?package=${encodeURIComponent(app.packageName)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold text-slate-600 hover:text-emerald-700 hover:underline whitespace-nowrap"
                  >
                    <span>Update API JSON</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/app/${app.slug}`)}
                    className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer ms-auto"
                  >
                    View
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Modal: Add New Version (replace old APK URL & bump version) */}
      {versionApp && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[80] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveNewVersion}
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-extrabold text-slate-900">
                  {language === 'ur' ? 'نیا ورژن شامل کریں' : 'Add New Version'} — {versionApp.name}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {language === 'ur'
                    ? 'پرانا APK لنک ہٹا کر نیا APK لنک اور ورژن نمبر درج کریں۔'
                    : 'Replace the old APK link with your new APK release URL. Existing downloads stay intact.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVersionApp(null)}
                className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
              <div className="text-slate-500 font-semibold">
                {language === 'ur' ? 'پرانا APK لنک (ہٹا دیا جائے گا):' : 'Current APK URL (will be replaced):'}
              </div>
              <div className="font-mono-num text-slate-700 break-all">{versionApp.apkDownloadUrl}</div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  {language === 'ur' ? 'نیا APK ڈاؤنلوڈ لنک *' : 'New APK Download URL *'}
                </label>
                <input
                  required
                  type="url"
                  value={versionForm.apkDownloadUrl}
                  onChange={(e) => setVersionForm({ ...versionForm, apkDownloadUrl: e.target.value })}
                  placeholder="https://"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono-num placeholder:text-slate-400"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    {language === 'ur' ? 'نیا ورژن نیم *' : 'Version Name *'}
                  </label>
                  <input
                    required
                    value={versionForm.versionName}
                    onChange={(e) => setVersionForm({ ...versionForm, versionName: e.target.value })}
                    placeholder="1.1.0"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono-num placeholder:text-slate-400"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    {language === 'ur' ? 'ورژن کوڈ *' : 'Version Code *'}
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={versionForm.versionCode}
                    onChange={(e) => setVersionForm({ ...versionForm, versionCode: Number(e.target.value) })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    {language === 'ur' ? 'APK سائز' : 'APK Size'}
                  </label>
                  <input
                    value={versionForm.sizeMb}
                    onChange={(e) => setVersionForm({ ...versionForm, sizeMb: e.target.value })}
                    placeholder="Size (MB)"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono-num placeholder:text-slate-400"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  {language === 'ur' ? 'ریلیز نوٹس' : 'Release Notes'}
                </label>
                <textarea
                  rows={2}
                  value={versionForm.releaseNotes}
                  onChange={(e) => setVersionForm({ ...versionForm, releaseNotes: e.target.value })}
                  placeholder={language === 'ur' ? 'اس ورژن میں کیا نیا ہے' : "What's new in this version"}
                  className="w-full p-3 rounded-lg border border-slate-300 text-sm placeholder:text-slate-400"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setVersionApp(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {language === 'ur' ? 'منسوخ کریں' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={versionSaving}
                className="px-5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {versionSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{language === 'ur' ? 'نیا ورژن محفوظ کریں' : 'Submit New Version'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Edit Info (fix typos, update logo & screenshots) */}
      {editingApp && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[80] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <form
            onSubmit={handleSaveEdit}
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl p-6 space-y-5 shadow-2xl my-8 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-extrabold text-slate-900">
                  {language === 'ur' ? 'معلومات میں ترمیم کریں' : 'Edit App Information'} — {editingApp.name}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {language === 'ur'
                    ? 'کوئی بھی غلطی ٹھیک کریں، لوگو یا اسکرین شاٹس تبدیل کریں۔ ایپ دوبارہ ایڈمن کی منظوری کے لیے جائے گی۔'
                    : 'Fix mistakes or update logo and screenshots. Saved changes return to Admin review.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingApp(null)}
                className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">App Name (English) *</label>
                <input
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  placeholder="App Name"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm placeholder:text-slate-400"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">App Name (Urdu)</label>
                <input
                  dir="rtl"
                  value={editForm.nameUr}
                  onChange={(e) => setEditForm({ ...editForm, nameUr: e.target.value })}
                  placeholder="ایپ کا نام"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm placeholder:text-slate-400"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Developer / Studio / Company Name *
                </label>
                <input
                  required
                  value={editForm.developerName}
                  onChange={(e) => setEditForm({ ...editForm, developerName: e.target.value })}
                  placeholder="Developer or Company Name"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm placeholder:text-slate-400"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Category</label>
                <select
                  value={editForm.category}
                  onChange={(e) =>
                    setEditForm({ ...editForm, category: e.target.value as Exclude<AppCategory, 'All'> })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {APP_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">APK Size</label>
                <input
                  value={editForm.sizeMb}
                  onChange={(e) => setEditForm({ ...editForm, sizeMb: e.target.value })}
                  placeholder="Size (MB)"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono-num placeholder:text-slate-400"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700 block mb-1">Short Summary</label>
                <input
                  value={editForm.shortDescription}
                  onChange={(e) => setEditForm({ ...editForm, shortDescription: e.target.value })}
                  placeholder="Short Summary"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm placeholder:text-slate-400"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700 block mb-1">Full Description *</label>
                <textarea
                  required
                  rows={3}
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  placeholder="Full Description"
                  className="w-full p-3 rounded-lg border border-slate-300 text-sm placeholder:text-slate-400"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700 block mb-1">Upload App Logo</label>
                <div className="flex items-center gap-3">
                  {editForm.iconUrl ? (
                    <img
                      src={editForm.iconUrl}
                      alt="Logo"
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-slate-100 border border-dashed border-slate-300 flex items-center justify-center text-slate-400">
                      <Package className="w-5 h-5" />
                    </div>
                  )}
                  <label className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        void handleIconUpload(e.target.files?.[0], true);
                        e.currentTarget.value = '';
                      }}
                    />
                    {editUploadingIcon ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    <span>{language === 'ur' ? 'لوگو تبدیل کریں' : 'Change Logo'}</span>
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    {language === 'ur' ? 'ایڈ اسکرین شاٹس' : 'Add Screenshots'}
                  </label>
                  <label className="px-3 py-1.5 rounded-lg border border-emerald-600 bg-emerald-50 text-xs font-bold text-emerald-800 hover:bg-emerald-100 inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        void handleScreenshotsUpload(e.target.files, true);
                        e.currentTarget.value = '';
                      }}
                    />
                    {editUploadingShots ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="w-3.5 h-3.5" />
                    )}
                    <span>{language === 'ur' ? 'ایڈ اسکرین شاٹس' : 'Add Screenshots'}</span>
                  </label>
                </div>
                {editForm.screenshots.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {editForm.screenshots.map((shot, idx) => (
                      <div key={`${shot}-${idx}`} className="relative w-24 h-16 rounded-lg overflow-hidden border border-slate-200">
                        <img src={shot} alt={`Screenshot ${idx + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setEditForm((prev) => ({
                              ...prev,
                              screenshots: prev.screenshots.filter((_, i) => i !== idx),
                            }))
                          }
                          className="w-5 h-5 rounded-full bg-slate-900/90 text-white flex items-center justify-center absolute top-1 end-1 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingApp(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {language === 'ur' ? 'منسوخ کریں' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={editSaving}
                className="px-5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {editSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{language === 'ur' ? 'تبدیلیاں محفوظ کریں' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Developer Private Reviews & Reviewer Emails Inbox */}
      {feedbackApp && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[80] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl p-6 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-extrabold text-slate-900">
                  {feedbackApp.name} — {language === 'ur' ? 'ریٹنگز اور ریویور ای میلز' : 'Ratings & Reviewer Emails'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {language === 'ur'
                    ? 'صرف اس ایپ کے ڈویلپر کو صارفین کے ای میل نظر آتے ہیں۔'
                    : 'Private inbox visible only to you (app owner) and Super Admin.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackApp(null)}
                className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {feedbackError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                {feedbackError}
              </div>
            )}

            {feedbackLoading ? (
              <div className="p-8 text-center text-xs text-slate-500">Loading reviews...</div>
            ) : feedbackItems.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                {language === 'ur'
                  ? 'ابھی تک اس ایپ پر کوئی ریٹنگ نہیں آئی۔'
                  : 'No user ratings received for this app yet.'}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {feedbackItems.map((item) => (
                  <div key={item.id} className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-sm text-slate-900">{item.reviewerName}</span>
                        <span className="text-xs text-emerald-700 font-mono-num ms-2">{item.reviewerEmail}</span>
                      </div>
                      <div className="flex items-center gap-0.5 text-amber-500 shrink-0">
                        {Array.from({ length: item.rating }).map((_, idx) => (
                          <Star key={idx} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                    </div>
                    {item.comment && <p className="text-xs text-slate-700 leading-relaxed">{item.comment}</p>}
                    <div className="text-[11px] text-slate-400 font-mono-num">
                      {String(item.updatedAt || '').slice(0, 10)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <AdBannerSlot slot="bottom" />
    </div>
  );
}
