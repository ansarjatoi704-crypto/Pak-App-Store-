export type Language = 'en' | 'ur';

export type AppCategory = 'All' | 'Apps' | 'Games' | 'Social' | 'Tools' | 'Islamic' | 'News';

export interface PrivacyFlags {
  collectsEmail: boolean;
  usesCameraOrMic: boolean;
  usesAds: boolean;
  usesAnalytics: boolean;
  usesLocation: boolean;
  sharesThirdParty: boolean;
  contactEmail?: string;
}

export interface SecurityScanReport {
  virusTotal: {
    mode: 'virustotal_live' | 'static_check';
    status: 'clean' | 'suspicious' | 'malicious' | 'unscanned';
    enginesChecked: number;
    detections: number;
    summary: string;
    scannedAt: string;
  };
  geminiGuard: {
    verdict: 'pass' | 'review' | 'reject';
    riskScore: number;
    summary: string;
    flags: string[];
    recommendations: string[];
    scannedAt: string;
    source: 'gemini_live' | 'unavailable';
  };
  overallStatus: 'clear' | 'needs_review' | 'high_risk';
}

export interface AppReview {
  id: string;
  appId: string;
  reviewerUid: string;
  reviewerName: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
}

export interface DeveloperFeedbackItem extends AppReview {
  appName: string;
  developerUid: string;
  reviewerEmail: string;
}

export interface StoreApp {
  id: string;
  slug: string;
  packageName: string;
  name: string;
  nameUr?: string;
  developerUid: string;
  developerName: string;
  developerEmail?: string;
  heardFrom?: string;
  category: Exclude<AppCategory, 'All'>;
  shortDescription: string;
  shortDescriptionUr?: string;
  description: string;
  descriptionUr?: string;
  iconUrl: string;
  bannerUrl?: string;
  screenshots: string[];
  rating: number;
  reviewsCount: number;
  downloadsCount: number;
  downloadsLabel?: string;
  sizeMb: string;
  versionName: string;
  versionCode: number;
  apkDownloadUrl: string;
  forceUpdate?: boolean;
  releaseNotes?: string;
  hasInAppPurchasesNote?: boolean;
  privacyMode: 'generator' | 'external_url';
  privacyPolicyUrl?: string;
  privacyFlags: PrivacyFlags;
  consentAccepted: boolean;
  consentAcceptedAt: string;
  status: 'approved' | 'pending' | 'rejected';
  rejectionReason?: string;
  securityReport?: SecurityScanReport;
  featured?: boolean;
  trending?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WebAdsConfig {
  enabled: boolean;
  topBannerCode: string;
  inFeedCode: string;
  appDetailsCode: string;
  appDetailsBottomCode?: string;
  privacyBannerCode: string;
  bottomBannerCode?: string;
  updatedAt?: string;
}

export interface StoreSettings {
  storeNameEn: string;
  storeNameUr: string;
  taglineEn: string;
  taglineUr: string;
  privacyPolicyEn: string;
  privacyPolicyUr: string;
  termsEn: string;
  termsUr: string;
  advertisingPolicyEn: string;
  advertisingPolicyUr: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: 'user' | 'admin';
  createdAt: string;
}
