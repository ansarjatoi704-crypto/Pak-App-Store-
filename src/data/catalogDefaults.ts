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
  appDetailsBottomCode: ADSTERRA_NATIVE_BANNER,
  privacyBannerCode: ADSTERRA_NATIVE_BANNER,
  bottomBannerCode: ADSTERRA_BANNER_320X50,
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

2. Ad Placement Transparency
All third-party ad tags are served inside clearly labeled responsive banner containers across the Home Page, In-Feed grid, App Details page, Legal pages, Developer Portal, and hosted App Privacy Policy pages.

3. No Fees or Commissions on Developers
Developers never pay listing fees or platform commissions on Pak App Store. External monetization inside your own app belongs 100% to you and must be handled independently inside your app.`,
  advertisingPolicyUr: `پاک ایپ اسٹور صارفین اور ڈویلپرز کے لیے کیسے 100% مفت رہتا ہے۔

1. اشتہاری نیٹ ورکس
پاک ایپ اسٹور صرف گوگل ایڈسینس، ایڈسٹیرا، مونی ٹیگ اور منظور شدہ بینر اشتہارات کے ذریعے چلایا جاتا ہے۔

2. اشتہارات کی شفافیت
تمام اشتہارات ہوم پیج، ان فیڈ گرڈ، ایپ ڈیٹیلز پیج، ڈویلپر پورٹل اور پرائیویسی پالیسی پیج پر واضح "اشتہار" لیبل کے ساتھ دکھائے جاتے ہیں۔

3. ڈویلپرز پر کوئی کمیشن یا فیس نہیں
ڈویلپرز سے کوئی لسٹنگ فیس یا کمیشن نہیں لیا جاتا۔ ایپ کے اندر اپنی کمائی مکمل طور پر ڈویلپر کی اپنی ایپ کے اندر ہوتی ہے۔`,
};

// Zero dummy/sample apps — only real apps submitted by developers & approved by Super Admin appear.
export const INITIAL_APPS: StoreApp[] = [];
