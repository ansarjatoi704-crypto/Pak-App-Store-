import type { StoreApp, StoreSettings, WebAdsConfig } from '../types';

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_pak_store_1797669394740.jpg';

// Live Adsterra Ad Codes (editable anytime from /ctrl-vault-9921-x7 → Ads & Monetization)
export const ADSTERRA_BANNER_320X50 = `<script>atOptions = {'key' : 'd505100d6f407b7e01b7c13b6d45033e','format' : 'iframe','height' : 50,'width' : 320,'params' : {}};</script><script data-cfasync="false" src="https://bauval.org"></script>`;

export const ADSTERRA_NATIVE_BANNER = `<script async fetchpriority="high" data-cfasync="false" src="https://bauval.org"></script><div id="container-008e35a482f3c0b31c75c918baa94ceb"></div>`;

export const DEFAULT_WEB_ADS: WebAdsConfig = {
  enabled: true,
  topBannerCode: ADSTERRA_BANNER_320X50,
  inFeedCode: ADSTERRA_NATIVE_BANNER,
  appDetailsCode: ADSTERRA_BANNER_320X50,
  privacyBannerCode: ADSTERRA_NATIVE_BANNER,
};

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeNameEn: 'Pak App Store',
  storeNameUr: 'پاک ایپ اسٹور',
  taglineEn: 'Free, verified Android app directory & discovery platform for Pakistan',
  taglineUr: 'پاکستان کے لیے 100% مفت اور محفوظ اینڈرائیڈ ایپ ڈائریکٹری',
  privacyPolicyEn: `Pak App Store respects the privacy of every visitor and independent developer across Pakistan.

1. Zero-Login Downloads
Visitors can browse listings and download free APKs or follow external Play Store links without creating an account or signing in.

2. Developer Accounts
Only independent developers publishing or updating apps sign in via Google Sign-In (Firebase Authentication). We store your name, email address, and profile avatar solely to manage your listed applications.

3. App-Specific Privacy Policies
Each third-party app listed on Pak App Store publishes its own dedicated Privacy Policy at /privacy/[app-slug]. Independent developers are responsible for accurately declaring permissions (camera, microphone, email, analytics, ads, location).

4. Web Advertising
Pak App Store is funded through non-intrusive web display advertising (such as Google AdSense, Adsterra, or Monetag) placed inside clearly labeled "Advertisement" containers. Ad networks may use cookies according to their own privacy policies.

5. Contact & Data Deletion
To request developer account deletion or privacy clarification, email privacy@pakappstore.pk.`,
  privacyPolicyUr: `پاک ایپ اسٹور پاکستان بھر کے تمام صارفین اور ڈویلپرز کی پرائیویسی کا مکمل احترام کرتا ہے۔

1. بغیر لاگ ان کے مفت ڈاؤنلوڈز
صارفین بغیر کسی اکاؤنٹ یا لاگ ان کے ایپس دیکھ سکتے ہیں اور مفت APK یا پلے اسٹور لنکس سے ڈاؤنلوڈ کر سکتے ہیں۔

2. ڈویلپر اکاؤنٹس
صرف وہ ڈویلپرز جو ایپ شائع یا اپڈیٹ کرنا چاہتے ہیں گوگل سائن ان استعمال کرتے ہیں۔

3. ایپس کی انفرادی پرائیویسی پالیسی
پاک ایپ اسٹور پر موجود ہر تھرڈ پارٹی ایپ کی اپنی الگ پرائیویسی پالیسی /privacy/[app-slug] پر موجود ہوتی ہے۔

4. ویب اشتہارات
پاک ایپ اسٹور کی مفت سروس کو برقرار رکھنے کے لیے ویب سائٹ پر گوگل ایڈسینس، ایڈسٹیرا یا مونی ٹیگ جیسے اشتہارات واضح طور پر "اشتہار" لیبل کے ساتھ دکھائے جاتے ہیں۔`,
  termsEn: `Welcome to Pak App Store. By accessing this directory or publishing an app listing, you agree to the following legally binding terms.

1. 100% Free App Directory & No Centralized Payments
Pak App Store operates strictly as a free app discovery and directory platform. Pak App Store does NOT process payments, hold user wallets, collect commissions, or sell in-app packages. If any developer offers coins, diamonds, or subscriptions inside their own app, all billing occurs strictly inside that developer's app independently.

2. Developer Liability & PECA Compliance
Every independent developer publishing an application on Pak App Store accepts 100% legal, civil, and criminal responsibility for their APK binary, external download link, copyrighted assets, user data handling, and in-app content under Pakistan's Prevention of Electronic Crimes Act (PECA 2016) and applicable intellectual property laws.

3. Automated Security Screening
All submitted apps and updates undergo automated VirusTotal URL screening and Google Gemini AI Content Guard analysis before entering the Super Admin review queue. Pak App Store reserves the right to remove any listing without notice.

4. API Isolation
Only the read-only update check endpoint (/api/latest-version?package=...) is permitted for external apps. External apps cannot access Pak App Store databases or internal endpoints.`,
  termsUr: `پاک ایپ اسٹور میں خوش آمدید۔ اس ڈائریکٹری کو استعمال کرنے یا کوئی ایپ شائع کرنے پر آپ مندرجہ ذیل شرائط سے اتفاق کرتے ہیں۔

1. 100% مفت ایپ ڈائریکٹری (کوئی مرکزی ادائیگی نظام نہیں)
پاک ایپ اسٹور صرف ایک مفت ایپ ڈائریکٹری ہے۔ ہم کسی قسم کی ادائیگی، والٹ، یا کمیشن وصول نہیں کرتے۔ اگر کسی ایپ میں کوائنز، ڈائمنڈز یا سبسکرپشن ہیں تو وہ مکمل طور پر ڈویلپر کی اپنی ایپ کے اندر ہی سنبھالے جاتے ہیں۔

2. ڈویلپر کی مکمل قانونی ذمہ داری (PECA قانون)
پاک ایپ اسٹور پر ایپ شائع کرنے والا ہر ڈویلپر اپنی APK فائل، کاپی رائٹ، صارف ڈیٹا اور ایپ مواد کا 100 فیصد قانونی اور اخلاقی ذمہ دار ہوگا (پیکا ایکٹ PECA 2016 کے تحت)۔

3. خودکار سیکیورٹی اسکریننگ
تمام ایپس اور اپڈیٹس شائع ہونے سے پہلے خودکار VirusTotal اسکین اور Google Gemini AI گارڈ سے گزارے جاتے ہیں۔`,
  advertisingPolicyEn: `How Pak App Store stays 100% free for visitors and developers.

1. Supported Ad Networks
Pak App Store monetizes solely through clearly labeled web advertising slots compatible with Google AdSense, Adsterra, Monetag, and approved direct sponsorships.

2. Sandboxed Ad Isolation
All third-party ad tags are served inside isolated, sandboxed banner frames across the Home Page, In-Feed grid, App Details page, and hosted App Privacy Policy pages.

3. No Fees or Commissions on Developers
Developers never pay listing fees or platform commissions on Pak App Store. External monetization inside your own app belongs 100% to you and must be handled independently inside your app.`,
  advertisingPolicyUr: `پاک ایپ اسٹور صارفین اور ڈویلپرز کے لیے کیسے 100% مفت رہتا ہے۔

1. اشتہاری نیٹ ورکس
پاک ایپ اسٹور صرف گوگل ایڈسینس، ایڈسٹیرا، مونی ٹیگ اور منظور شدہ بینر اشتہارات کے ذریعے چلایا جاتا ہے۔

2. محفوظ بینر فریمز
تمام اشتہارات ہوم پیج، ان فیڈ گرڈ، ایپ ڈیٹیلز پیج اور پرائیویسی پالیسی پیج پر الگ اور محفوظ بینر فریم میں دکھائے جاتے ہیں۔

3. ڈویلپرز پر کوئی کمیشن یا فیس نہیں
ڈویلپرز سے کوئی لسٹنگ فیس یا کمیشن نہیں لیا جاتا۔ ایپ کے اندر اپنی کمائی مکمل طور پر ڈویلپر کی اپنی ایپ کے اندر ہوتی ہے۔`,
};

export const INITIAL_APPS: StoreApp[] = [
  {
    id: 'app-nazara',
    slug: 'nazara',
    packageName: 'com.nazara.media',
    name: 'Nazara',
    nameUr: 'نظارہ',
    developerUid: 'dev-nazara-studio',
    developerName: 'Crescent Media Labs',
    developerEmail: 'support@crescentlabs.pk',
    category: 'Apps',
    shortDescription: 'HD regional streaming, documentaries, and live Urdu broadcasts.',
    shortDescriptionUr: 'ایچ ڈی دستاویزی فلمیں، لائیو اردو نشریات اور ویڈیو اسٹریمنگ۔',
    description:
      'Nazara delivers curated Pakistani documentaries, cultural programs, and family-friendly live broadcasts in crisp adaptive HD. Built for low-bandwidth 3G/4G connections with automatic offline caching and seamless Urdu/English subtitles. Automatic in-app updates powered by Pak App Store.',
    descriptionUr:
      'نظارہ ایپ پاکستان کی بہترین دستاویزی فلمیں، ثقافتی پروگرام اور خاندانی لائیو نشریات کم انٹرنیٹ اسپیڈ پر بھی بہترین ایچ ڈی کوالٹی میں پیش کرتی ہے۔',
    iconUrl: '/src/assets/images/icon_nazara_1797669394876.jpg',
    screenshots: [
      '/src/assets/images/hero_pak_store_1797669394740.jpg',
      '/src/assets/images/icon_nazara_1797669394876.jpg',
    ],
    rating: 4.9,
    reviewsCount: 14820,
    downloadsCount: 125000,
    downloadsLabel: '100K+',
    sizeMb: '42 MB',
    versionName: '2.4.0',
    versionCode: 24,
    apkDownloadUrl: 'https://github.com/pak-app-store/releases/download/nazara-v2.4.0/nazara-2.4.0.apk',
    forceUpdate: false,
    releaseNotes: 'Improved Urdu captions, faster HD streaming buffer, and minor bug fixes.',
    hasInAppPurchasesNote: true,
    privacyMode: 'generator',
    privacyFlags: {
      collectsEmail: true,
      usesCameraOrMic: false,
      usesAds: true,
      usesAnalytics: true,
      usesLocation: false,
      sharesThirdParty: false,
      contactEmail: 'privacy@crescentlabs.pk',
    },
    consentAccepted: true,
    consentAcceptedAt: '2026-12-01T08:00:00.000Z',
    status: 'approved',
    featured: true,
    trending: true,
    securityReport: {
      virusTotal: {
        mode: 'static_check',
        status: 'clean',
        enginesChecked: 70,
        detections: 0,
        summary: 'Clean APK manifest and valid HTTPS release link.',
        scannedAt: '2026-12-10T09:50:00.000Z',
      },
      geminiGuard: {
        verdict: 'pass',
        riskScore: 4,
        summary: 'Family-friendly media streaming app with consistent privacy declarations.',
        flags: [],
        recommendations: ['Keep release notes updated on each version increment.'],
        scannedAt: '2026-12-10T09:51:00.000Z',
        source: 'gemini_live',
      },
      overallStatus: 'clear',
    },
    createdAt: '2026-11-12T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
  },
  {
    id: 'app-cricket-arena',
    slug: 'lahore-cricket-arena',
    packageName: 'com.cricket.lahorearena',
    name: 'Lahore Cricket Arena',
    nameUr: 'لاہور کرکٹ ایرینا',
    developerUid: 'dev-indus-games',
    developerName: 'Indus Play Interactive',
    developerEmail: 'team@indusplay.pk',
    category: 'Games',
    shortDescription: 'Fast-paced 3D street and stadium cricket with local leagues.',
    shortDescriptionUr: 'تیز رفتار اسٹیڈیم اور گلی کرکٹ، لوکل لیگ اور ملٹی پلیئر موڈ کے ساتھ۔',
    description:
      'Step onto iconic Pakistani stadium pitches with realistic bowling physics, swipe batting controls, and real-time 2-over knockouts. Play solo tournaments or friendly multiplayer matches anywhere.',
    descriptionUr:
      'حقیقت پسندانہ باؤلنگ اور آسان بیٹنگ کنٹرولز کے ساتھ لاہور، کراچی اور راولپنڈی کے مشہور اسٹیڈیمز میں کرکٹ کھیلیں۔',
    iconUrl: '/src/assets/images/icon_cricket_arena_1797669395560.jpg',
    screenshots: [
      '/src/assets/images/icon_cricket_arena_1797669395560.jpg',
      '/src/assets/images/hero_pak_store_1797669394740.jpg',
    ],
    rating: 4.8,
    reviewsCount: 9410,
    downloadsCount: 84000,
    downloadsLabel: '50K+',
    sizeMb: '118 MB',
    versionName: '3.1.0',
    versionCode: 31,
    apkDownloadUrl: 'https://github.com/pak-app-store/releases/download/cricket-v3.1.0/cricket-arena.apk',
    forceUpdate: true,
    releaseNotes: 'New night stadium mode and updated multiplayer matchmaking.',
    hasInAppPurchasesNote: true,
    privacyMode: 'generator',
    privacyFlags: {
      collectsEmail: true,
      usesCameraOrMic: false,
      usesAds: true,
      usesAnalytics: true,
      usesLocation: false,
      sharesThirdParty: false,
      contactEmail: 'privacy@indusplay.pk',
    },
    consentAccepted: true,
    consentAcceptedAt: '2026-11-28T11:30:00.000Z',
    status: 'approved',
    featured: true,
    trending: true,
    securityReport: {
      virusTotal: {
        mode: 'static_check',
        status: 'clean',
        enginesChecked: 70,
        detections: 0,
        summary: 'No suspicious permissions or bundled adware detected.',
        scannedAt: '2026-12-12T08:00:00.000Z',
      },
      geminiGuard: {
        verdict: 'pass',
        riskScore: 6,
        summary: 'Sports game with clear disclosures and verified external download link.',
        flags: [],
        recommendations: [],
        scannedAt: '2026-12-12T08:01:00.000Z',
        source: 'gemini_live',
      },
      overallStatus: 'clear',
    },
    createdAt: '2026-10-15T09:00:00.000Z',
    updatedAt: '2026-12-12T08:15:00.000Z',
  },
  {
    id: 'app-rozana-khata',
    slug: 'rozana-khata',
    packageName: 'com.rozana.khata',
    name: 'Rozana Khata',
    nameUr: 'روزانہ کھاتہ',
    developerUid: 'dev-karachi-tools',
    developerName: 'Meezan Digital Works',
    developerEmail: 'hello@meezandigital.pk',
    category: 'Tools',
    shortDescription: 'Complete offline business ledger, GST invoicing, and PDF reports.',
    shortDescriptionUr: 'دکانداروں اور کاروبار کے لیے آف لائن کھاتہ، بلنگ اور پی ڈی ایف رپورٹس۔',
    description:
      'Designed specifically for Pakistani shopkeepers, wholesalers, and freelancers. Track daily udhar, generate branded PKR PDF invoices, and back up your entire ledger offline without monthly fees.',
    descriptionUr:
      'پاکستانی دکانداروں، ہول سیلرز اور فری لانسرز کے لیے مکمل آف لائن کھاتہ بک۔ روزانہ کا حساب کتاب، ادھار ریمائنڈر اور پی ڈی ایف بل بغیر کسی ماہانہ فیس کے تیار کریں۔',
    iconUrl: '/src/assets/images/icon_rozana_khata_1797669394785.jpg',
    screenshots: [
      '/src/assets/images/icon_rozana_khata_1797669394785.jpg',
      '/src/assets/images/hero_pak_store_1797669394740.jpg',
    ],
    rating: 4.9,
    reviewsCount: 6240,
    downloadsCount: 41000,
    downloadsLabel: '40K+',
    sizeMb: '19 MB',
    versionName: '1.8.2',
    versionCode: 18,
    apkDownloadUrl: 'https://github.com/pak-app-store/releases/download/rozana-v1.8.2/rozana-khata.apk',
    forceUpdate: false,
    releaseNotes: 'Offline backup export and PDF invoice improvements.',
    privacyMode: 'generator',
    privacyFlags: {
      collectsEmail: false,
      usesCameraOrMic: false,
      usesAds: false,
      usesAnalytics: true,
      usesLocation: false,
      sharesThirdParty: false,
      contactEmail: 'privacy@meezandigital.pk',
    },
    consentAccepted: true,
    consentAcceptedAt: '2026-11-20T09:00:00.000Z',
    status: 'approved',
    featured: true,
    trending: true,
    securityReport: {
      virusTotal: {
        mode: 'static_check',
        status: 'clean',
        enginesChecked: 70,
        detections: 0,
        summary: 'Zero network tracking or ad SDK detections.',
        scannedAt: '2026-12-08T14:20:00.000Z',
      },
      geminiGuard: {
        verdict: 'pass',
        riskScore: 2,
        summary: 'Legitimate offline business utility with transparent privacy profile.',
        flags: [],
        recommendations: [],
        scannedAt: '2026-12-08T14:21:00.000Z',
        source: 'gemini_live',
      },
      overallStatus: 'clear',
    },
    createdAt: '2026-09-25T10:00:00.000Z',
    updatedAt: '2026-12-08T14:30:00.000Z',
  },
  {
    id: 'app-bazaar-chat',
    slug: 'bazaar-chat',
    packageName: 'com.bazaar.chat',
    name: 'Bazaar Chat',
    nameUr: 'بازار چیٹ',
    developerUid: 'dev-indus-games',
    developerName: 'Indus Play Interactive',
    developerEmail: 'team@indusplay.pk',
    category: 'Social',
    shortDescription: 'Fast voice notes, local trade groups, and Urdu sticker messaging.',
    shortDescriptionUr: 'تیز وائس نوٹس، لوکل کمیونٹی گروپس اور اردو اسٹیکرز کے ساتھ چیٹ ایپ۔',
    description:
      'Connect with neighborhood groups, buyers, and community channels with crystal-clear low-data voice notes and native Urdu script support.',
    descriptionUr:
      'اپنے شہر کے گروپس، دوستوں اور کاروباری حلقوں سے کم ڈیٹا استعمال کرنے والے وائس نوٹس اور خوبصورت اردو اسٹیکرز کے ذریعے جڑے رہیں۔',
    iconUrl: '/src/assets/images/icon_bazaar_chat_1797669395367.jpg',
    screenshots: ['/src/assets/images/icon_bazaar_chat_1797669395367.jpg'],
    rating: 4.6,
    reviewsCount: 3890,
    downloadsCount: 28500,
    downloadsLabel: '25K+',
    sizeMb: '34 MB',
    versionName: '1.2.5',
    versionCode: 12,
    apkDownloadUrl: 'https://github.com/pak-app-store/releases/download/bazaar-v1.2.5/bazaar-chat.apk',
    forceUpdate: false,
    releaseNotes: 'End-to-end encrypted voice notes and Urdu sticker packs.',
    privacyMode: 'generator',
    privacyFlags: {
      collectsEmail: true,
      usesCameraOrMic: true,
      usesAds: false,
      usesAnalytics: true,
      usesLocation: false,
      sharesThirdParty: false,
      contactEmail: 'privacy@indusplay.pk',
    },
    consentAccepted: true,
    consentAcceptedAt: '2026-11-18T14:00:00.000Z',
    status: 'approved',
    featured: false,
    trending: true,
    createdAt: '2026-10-02T10:00:00.000Z',
    updatedAt: '2026-12-05T16:45:00.000Z',
  },
  {
    id: 'app-salam-prayer',
    slug: 'salam-prayer-qibla',
    packageName: 'com.salam.prayer',
    name: 'Salam Prayer & Qibla',
    nameUr: 'سلام نماز و قبلہ',
    developerUid: 'dev-noor-islamic',
    developerName: 'Noor Heritage Studio',
    developerEmail: 'support@noorheritage.pk',
    category: 'Islamic',
    shortDescription: 'Accurate Hanafi & Shafi prayer times, offline Qibla, and audio Quran.',
    shortDescriptionUr: 'حنفی و شافعی اوقاتِ نماز، آف لائن قبلہ نما اور تلاوتِ قرآن مجید۔',
    description:
      'Ad-free prayer timings calibrated for over 120 Pakistani cities with Karachi University calculation standard, precision offline Qibla compass, daily duas, and Hijri calendar widget.',
    descriptionUr:
      'پاکستان کے 120 سے زائد شہروں کے لیے بالکل درست اوقاتِ نماز، آف لائن قبلہ سمت، روزانہ کی مسنون دعائیں اور ہجری کیلنڈر۔',
    iconUrl: '/src/assets/images/icon_salam_prayer_1797669395723.jpg',
    screenshots: ['/src/assets/images/icon_salam_prayer_1797669395723.jpg'],
    rating: 4.9,
    reviewsCount: 19340,
    downloadsCount: 210000,
    downloadsLabel: '200K+',
    sizeMb: '27 MB',
    versionName: '1.5.0',
    versionCode: 15,
    apkDownloadUrl: 'https://github.com/pak-app-store/releases/download/salam-v1.5.0/salam-prayer.apk',
    forceUpdate: false,
    releaseNotes: 'Accurate Hanafi & Shafi timings across 120 Pakistani cities.',
    privacyMode: 'generator',
    privacyFlags: {
      collectsEmail: false,
      usesCameraOrMic: false,
      usesAds: false,
      usesAnalytics: false,
      usesLocation: true,
      sharesThirdParty: false,
      contactEmail: 'privacy@noorheritage.pk',
    },
    consentAccepted: true,
    consentAcceptedAt: '2026-10-01T09:00:00.000Z',
    status: 'approved',
    featured: true,
    trending: false,
    createdAt: '2026-08-20T10:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'app-dawn-digest',
    slug: 'markaz-urdu-news',
    packageName: 'com.markaz.urdunews',
    name: 'Markaz Urdu News',
    nameUr: 'مرکز اردو نیوز',
    developerUid: 'dev-nazara-studio',
    developerName: 'Crescent Media Labs',
    developerEmail: 'support@crescentlabs.pk',
    category: 'News',
    shortDescription: 'Concise morning headlines, economy briefs, and cricket alerts.',
    shortDescriptionUr: 'صبح کی تازہ خبریں، معاشی جائزے اور کرکٹ اپڈیٹس ایک جگہ۔',
    description:
      'Stay updated with distraction-free Urdu and English journalism covering national headlines, PSL scores, currency rates, and tech launches across Pakistan.',
    descriptionUr:
      'قومی خبریں، معاشی صورتحال، کرنسی ریٹس اور کھیلوں کی تازہ ترین اپڈیٹس بغیر کسی شور شرابے کے ایک ہی صاف ایپ میں پڑھیں۔',
    iconUrl: '/src/assets/images/icon_nazara_1797669394876.jpg',
    screenshots: ['/src/assets/images/hero_pak_store_1797669394740.jpg'],
    rating: 4.5,
    reviewsCount: 2180,
    downloadsCount: 15400,
    downloadsLabel: '10K+',
    sizeMb: '14 MB',
    versionName: '1.1.0',
    versionCode: 11,
    apkDownloadUrl: 'https://github.com/pak-app-store/releases/download/markaz-v1.1.0/markaz-news.apk',
    forceUpdate: false,
    releaseNotes: 'Morning briefing cards and offline reading mode.',
    privacyMode: 'generator',
    privacyFlags: {
      collectsEmail: false,
      usesCameraOrMic: false,
      usesAds: true,
      usesAnalytics: true,
      usesLocation: false,
      sharesThirdParty: false,
      contactEmail: 'privacy@crescentlabs.pk',
    },
    consentAccepted: true,
    consentAcceptedAt: '2026-11-10T10:00:00.000Z',
    status: 'approved',
    featured: false,
    trending: false,
    createdAt: '2026-11-10T10:00:00.000Z',
    updatedAt: '2026-12-03T12:00:00.000Z',
  },
];
