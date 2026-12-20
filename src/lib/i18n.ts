import type { Language } from '../types';

export const COPY = {
  en: {
    storeFallbackName: 'Pak App Store',
    navExplore: 'Explore',
    navGames: 'Games',
    navDeveloper: 'Developers',
    searchPlaceholder: 'Search free apps, games, developers...',
    signIn: 'Sign In / Login',
    signOut: 'Sign Out',
    heroTitle: "Pakistan's free Android app directory",
    heroSubtitle:
      'Discover verified free apps, Islamic utilities, and local games with instant one-click APK downloads — zero login required.',
    browseApps: 'Browse Apps',
    publishApp: 'Publish App',
    featuredSection: 'Featured Releases',
    trendingSection: 'Trending Free Apps',
    allAppsSection: 'Explore All Apps',
    categories: {
      All: 'All',
      Apps: 'Apps',
      Games: 'Games',
      Social: 'Social',
      Tools: 'Tools',
      Islamic: 'Islamic',
      News: 'News',
    },
    reviews: 'Reviews',
    downloads: 'Downloads',
    size: 'Size',
    privacyPolicy: 'Privacy Policy',
    downloadFree: 'Download APK (Free)',
    shareApp: 'Share',
    linkCopied: 'Link Copied!',
    free: 'Free',
    whatsNew: "What's New",
    aboutApp: 'About this app',
    screenshots: 'App Screenshots',
    securityOverview: 'Security Verification',
    independentBillingNote:
      'Free directory download. Any optional in-app items, coins, or subscriptions are handled solely inside the developer’s own app.',
    footerPrivacy: 'Privacy Policy',
    footerTerms: 'Terms & Developer Liability',
    footerAdsPolicy: 'Free Directory & Ad Policy',
    footerCopyright: 'All rights reserved.',
    noAppsFound: 'No apps match your search or category.',
    advertisement: 'Advertisement',
  },
  ur: {
    storeFallbackName: 'پاک ایپ اسٹور',
    navExplore: 'دریافت کریں',
    navGames: 'گیمز',
    navDeveloper: 'ڈویلپرز',
    searchPlaceholder: 'مفت ایپس، گیمز یا ڈویلپر تلاش کریں...',
    signIn: 'سائن ان / لاگ ان',
    signOut: 'سائن آؤٹ',
    heroTitle: 'پاکستان کی مفت اینڈرائیڈ ایپ ڈائریکٹری',
    heroSubtitle:
      'بغیر لاگ ان کے فوری ایک کلک ڈاؤنلوڈ کے ساتھ محفوظ ایپس، اسلامی سہولیات اور مقامی گیمز دریافت کریں۔',
    browseApps: 'ایپس دیکھیں',
    publishApp: 'ایپ شائع کریں',
    featuredSection: 'نمایاں ریلیزز',
    trendingSection: 'مقبول مفت ایپس',
    allAppsSection: 'تمام ایپس دریافت کریں',
    categories: {
      All: 'سب',
      Apps: 'ایپس',
      Games: 'گیمز',
      Social: 'سوشل',
      Tools: 'ٹولز',
      Islamic: 'اسلامی',
      News: 'خبریں',
    },
    reviews: 'ریویوز',
    downloads: 'ڈاؤنلوڈز',
    size: 'سائز',
    privacyPolicy: 'پرائیویسی پالیسی',
    downloadFree: 'APK ڈاؤنلوڈ کریں (مفت)',
    shareApp: 'شیئر کریں',
    linkCopied: 'لنک کاپی ہو گیا!',
    free: 'مفت',
    whatsNew: 'نئی تبدیلیاں',
    aboutApp: 'اس ایپ کے بارے میں',
    screenshots: 'ایپ اسکرین شاٹس',
    securityOverview: 'سیکیورٹی تصدیق',
    independentBillingNote:
      'مفت ڈائریکٹری ڈاؤنلوڈ۔ ایپ کے اندر کوئی بھی کوائنز، ڈائمنڈز یا سبسکرپشن مکمل طور پر ڈویلپر کی اپنی ایپ کے اندر ہی سنبھالی جاتی ہیں۔',
    footerPrivacy: 'پرائیویسی پالیسی',
    footerTerms: 'شرائط و ضوابط اور ڈویلپر ذمہ داری',
    footerAdsPolicy: 'مفت ڈائریکٹری اور اشتہارات کی پالیسی',
    footerCopyright: 'جملہ حقوق محفوظ ہیں۔',
    noAppsFound: 'آپ کی تلاش کے مطابق کوئی ایپ نہیں ملی۔',
    advertisement: 'اشتہار',
  },
} as const;

export function getText(lang: Language, en: string, ur?: string): string {
  return lang === 'ur' && ur ? ur : en;
}

export function isValidHttpUrl(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}
