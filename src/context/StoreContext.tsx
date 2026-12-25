import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  onSnapshot,
  query,
  where,
  increment,
} from 'firebase/firestore';
import { auth, db, signInWithGooglePopup, signOutUser } from '../lib/firebase';
import { DEFAULT_STORE_SETTINGS, DEFAULT_WEB_ADS } from '../data/catalogDefaults';
import type {
  Language,
  StoreApp,
  StoreSettings,
  UserProfile,
  WebAdsConfig,
} from '../types';

const STATIC_ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL || 'aloneroot00@gmail.com')
  .trim()
  .toLowerCase();

/**
 * Recursively strips `undefined` values because Cloud Firestore rejects
 * documents containing any `undefined` field value.
 */
function stripUndefined<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (input && typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return input;
}

interface StoreContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  authLoading: boolean;
  isSuperAdminUser: boolean;
  loginWithGoogle: () => Promise<FirebaseUser | null>;
  signInModalOpen: boolean;
  signInError: string | null;
  clearSignInError: () => void;
  closeSignInModal: () => void;
  logout: () => Promise<void>;
  apps: StoreApp[];
  appsLoading: boolean;
  appsError: string | null;
  storeSettings: StoreSettings;
  webAds: WebAdsConfig;
  toast: { type: 'success' | 'error' | 'info'; message: string } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  clearToast: () => void;
  // Admin session token held strictly in memory (never localStorage)
  adminToken: string | null;
  setAdminToken: (token: string | null) => void;
  // Mutations
  saveStoreSettings: (settings: StoreSettings) => Promise<void>;
  saveWebAds: (ads: WebAdsConfig) => Promise<void>;
  submitApp: (appData: Omit<StoreApp, 'id' | 'createdAt' | 'updatedAt' | 'status'>) => Promise<string>;
  updateAppInfo: (
    appId: string,
    patch: Partial<
      Pick<
        StoreApp,
        | 'name'
        | 'nameUr'
        | 'developerName'
        | 'category'
        | 'shortDescription'
        | 'description'
        | 'sizeMb'
        | 'iconUrl'
        | 'screenshots'
        | 'heardFrom'
        | 'hasInAppPurchasesNote'
        | 'privacyMode'
        | 'privacyPolicyUrl'
        | 'privacyFlags'
        | 'releaseNotes'
      >
    >
  ) => Promise<void>;
  publishNewVersion: (
    appId: string,
    versionData: {
      apkDownloadUrl: string;
      versionName: string;
      versionCode: number;
      sizeMb: string;
      releaseNotes: string;
    }
  ) => Promise<void>;
  submitAppReview: (app: StoreApp, rating: number, comment: string) => Promise<void>;
  reviewApp: (appId: string, status: 'approved' | 'rejected', rejectionReason?: string) => Promise<void>;
  deleteApp: (appId: string) => Promise<void>;
  incrementAppDownload: (appId: string) => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const LOCAL_LANG_KEY = 'pas_lang_pref';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_LANG_KEY);
      return saved === 'ur' ? 'ur' : 'en';
    } catch {
      return 'en';
    }
  });

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [signInModalOpen, setSignInModalOpen] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);

  // Scoped Firestore maps merged cleanly so rules never block public/developer reads
  const [approvedAppsMap, setApprovedAppsMap] = useState<Record<string, StoreApp>>({});
  const [myAppsMap, setMyAppsMap] = useState<Record<string, StoreApp>>({});
  const [adminAppsMap, setAdminAppsMap] = useState<Record<string, StoreApp>>({});
  const [optimisticAppsMap, setOptimisticAppsMap] = useState<Record<string, StoreApp>>({});
  const [appsLoading, setAppsLoading] = useState(true);
  const [appsError, setAppsError] = useState<string | null>(null);

  const [storeSettings, setStoreSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [webAds, setWebAds] = useState<WebAdsConfig>(DEFAULT_WEB_ADS);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);
  const popupInFlightRef = useRef(false);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
  }, []);

  const clearToast = useCallback(() => setToast(null), []);
  const clearSignInError = useCallback(() => setSignInError(null), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(LOCAL_LANG_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Keep <html lang dir> synced for authentic RTL Urdu layout
  useEffect(() => {
    document.documentElement.lang = language === 'ur' ? 'ur' : 'en';
    document.documentElement.dir = language === 'ur' ? 'rtl' : 'ltr';
  }, [language]);

  // Dynamic tab title synced to Admin store branding
  useEffect(() => {
    document.title = `${storeSettings.storeNameEn} — ${storeSettings.storeNameUr}`;
  }, [storeSettings.storeNameEn, storeSettings.storeNameUr]);

  const isSuperAdminUser = useMemo(() => {
    const emailMatch = Boolean(
      firebaseUser?.email && firebaseUser.email.trim().toLowerCase() === STATIC_ADMIN_EMAIL
    );
    return profile?.role === 'admin' || emailMatch;
  }, [firebaseUser, profile]);

  // 1. Firebase Auth listener + Automatic Super Admin role bootstrap (no redirect flow)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setMyAppsMap({});
        setAdminAppsMap({});
        setAuthLoading(false);
        return;
      }

      let isAdminEmail = false;
      if (user.email) {
        let checkedByServer = false;
        try {
          const checkRes = await fetch('/api/auth/check-admin-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: user.email }),
          });
          if (checkRes.ok && checkRes.headers.get('content-type')?.includes('application/json')) {
            const checkData = (await checkRes.json()) as { isAdminEmail?: boolean };
            isAdminEmail = Boolean(checkData.isAdminEmail);
            checkedByServer = true;
          }
        } catch {
          // static SPA mode — fall through to Firebase Auth email check below
        }
        if (!checkedByServer) {
          isAdminEmail = user.email.trim().toLowerCase() === STATIC_ADMIN_EMAIL;
        }
      }

      const targetRole: 'user' | 'admin' = isAdminEmail ? 'admin' : 'user';
      const fallbackProfile: UserProfile = {
        uid: user.uid,
        email: user.email || '',
        displayName: user.displayName || user.email?.split('@')[0] || 'Developer',
        ...(user.photoURL ? { photoURL: user.photoURL } : {}),
        role: targetRole,
        createdAt: new Date().toISOString(),
      };

      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const data = snap.data() as Partial<UserProfile>;
          const resolvedRole: 'user' | 'admin' =
            isAdminEmail || data.role === 'admin' ? 'admin' : 'user';

          // Automatically bootstrap role: "admin" in Firestore for ADMIN_EMAIL
          if (isAdminEmail && data.role !== 'admin') {
            await setDoc(userRef, { role: 'admin', email: user.email || '' }, { merge: true });
          }

          setProfile({
            ...fallbackProfile,
            ...data,
            uid: user.uid,
            role: resolvedRole,
          });
        } else {
          await setDoc(userRef, stripUndefined(fallbackProfile));
          setProfile(fallbackProfile);
        }
      } catch (err) {
        console.warn('Firestore profile bootstrap warning:', err);
        setProfile(fallbackProfile);
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, []);

  // 2. Real-time Firestore listeners for public store_settings and web_ads
  useEffect(() => {
    const settingsRef = doc(db, 'app_config', 'store_settings');
    const unsubSettings = onSnapshot(
      settingsRef,
      (snap) => {
        if (snap.exists()) {
          setStoreSettings({
            ...DEFAULT_STORE_SETTINGS,
            ...(snap.data() as Partial<StoreSettings>),
          });
        }
      },
      () => {
        // Keep defaults gracefully if config doc not yet created
      }
    );

    const adsRef = doc(db, 'app_config', 'web_ads');
    const unsubAds = onSnapshot(
      adsRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<WebAdsConfig>;
          setWebAds({
            enabled: typeof data.enabled === 'boolean' ? data.enabled : true,
            topBannerCode: data.topBannerCode?.trim() ? data.topBannerCode : DEFAULT_WEB_ADS.topBannerCode,
            inFeedCode: data.inFeedCode?.trim() ? data.inFeedCode : DEFAULT_WEB_ADS.inFeedCode,
            appDetailsCode: data.appDetailsCode?.trim() ? data.appDetailsCode : DEFAULT_WEB_ADS.appDetailsCode,
            appDetailsBottomCode: data.appDetailsBottomCode?.trim()
              ? data.appDetailsBottomCode
              : DEFAULT_WEB_ADS.appDetailsBottomCode,
            privacyBannerCode: data.privacyBannerCode?.trim()
              ? data.privacyBannerCode
              : DEFAULT_WEB_ADS.privacyBannerCode,
            bottomBannerCode: data.bottomBannerCode?.trim()
              ? data.bottomBannerCode
              : DEFAULT_WEB_ADS.bottomBannerCode,
            updatedAt: data.updatedAt,
          });
        }
      },
      () => {
        // Keep default ads config gracefully
      }
    );

    return () => {
      unsubSettings();
      unsubAds();
    };
  }, []);

  // 3a. Public listener: ONLY approved apps (passes Firestore rules for every visitor)
  useEffect(() => {
    const approvedQuery = query(collection(db, 'apps'), where('status', '==', 'approved'));
    const unsub = onSnapshot(
      approvedQuery,
      (snap) => {
        const next: Record<string, StoreApp> = {};
        for (const d of snap.docs) {
          next[d.id] = { ...(d.data() as Omit<StoreApp, 'id'>), id: d.id };
        }
        setApprovedAppsMap(next);
        setAppsLoading(false);
      },
      (err) => {
        console.warn('Approved apps listener error:', err);
        setAppsLoading(false);
      }
    );
    return () => unsub();
  }, []);

  // 3b. Developer listener: ALL apps owned by the signed-in user (pending + approved + rejected)
  useEffect(() => {
    if (!firebaseUser) {
      setMyAppsMap({});
      return;
    }
    const mineQuery = query(collection(db, 'apps'), where('developerUid', '==', firebaseUser.uid));
    const unsub = onSnapshot(
      mineQuery,
      (snap) => {
        const next: Record<string, StoreApp> = {};
        for (const d of snap.docs) {
          next[d.id] = { ...(d.data() as Omit<StoreApp, 'id'>), id: d.id };
        }
        setMyAppsMap(next);
        setOptimisticAppsMap((prev) => {
          const updated = { ...prev };
          for (const id of Object.keys(next)) {
            delete updated[id];
          }
          return updated;
        });
      },
      (err) => {
        console.warn('Developer my-apps listener error:', err);
        setAppsError(
          `Could not load your submitted apps from Firestore (${err.message}). Please publish the updated firestore.rules in Firebase Console.`
        );
      }
    );
    return () => unsub();
  }, [firebaseUser]);

  // 3c. Super Admin listener: ENTIRE apps collection (all pending, approved, rejected)
  useEffect(() => {
    if (!firebaseUser || !isSuperAdminUser) {
      setAdminAppsMap({});
      setAppsError(null);
      return;
    }
    const unsub = onSnapshot(
      collection(db, 'apps'),
      (snap) => {
        const next: Record<string, StoreApp> = {};
        for (const d of snap.docs) {
          next[d.id] = { ...(d.data() as Omit<StoreApp, 'id'>), id: d.id };
        }
        setAdminAppsMap(next);
        setAppsError(null);
      },
      (err) => {
        console.warn('Admin full apps listener error:', err);
        setAppsError(
          `Admin queue read blocked by Firestore (${err.message}). Publish the updated firestore.rules in Firebase Console for aloneroot00@gmail.com.`
        );
      }
    );
    return () => unsub();
  }, [firebaseUser, isSuperAdminUser]);

  // Merge all scoped maps deterministically (newest updatedAt first)
  const apps = useMemo(() => {
    const merged: Record<string, StoreApp> = {
      ...approvedAppsMap,
      ...myAppsMap,
      ...adminAppsMap,
      ...optimisticAppsMap,
    };
    return Object.values(merged).sort((a, b) =>
      String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || ''))
    );
  }, [approvedAppsMap, myAppsMap, adminAppsMap, optimisticAppsMap]);

  // ------------------------------------------------------------------
  // Auth Actions — Instant signInWithPopup directly on click gesture
  // (Zero signInWithRedirect handler page!)
  // ------------------------------------------------------------------
  const loginWithGoogle = useCallback(async () => {
    if (popupInFlightRef.current) return auth.currentUser;
    popupInFlightRef.current = true;
    setSignInError(null);
    try {
      const cred = await signInWithGooglePopup();
      setSignInModalOpen(false);
      showToast(language === 'ur' ? 'گوگل کے ذریعے کامیابی سے لاگ ان ہو گئے۔' : 'Signed in with Google.', 'success');
      return cred.user;
    } catch (err) {
      const code = typeof err === 'object' && err && 'code' in err ? String((err as { code: unknown }).code) : '';
      let msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      if (code === 'auth/popup-blocked') {
        msg =
          language === 'ur'
            ? 'آپ کے براؤزر نے گوگل لاگ ان پاپ اپ بلاک کر دیا ہے۔ براہ کرم براؤزر ایڈریس بار میں پاپ اپ کی اجازت دیں اور دوبارہ کوشش کریں۔'
            : 'Your browser blocked the Google Sign-In popup. Allow popups for this site in your browser and click Retry.';
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        msg =
          language === 'ur'
            ? 'سائن ان پاپ اپ مکمل ہونے سے پہلے بند ہو گیا۔ دوبارہ کوشش کریں۔'
            : 'Sign-in popup was closed before completing. Click below to try again.';
      } else if (code === 'auth/unauthorized-domain') {
        msg =
          'This domain is not authorized yet in Firebase Console → Authentication → Settings → Authorized domains.';
      }
      setSignInError(msg);
      setSignInModalOpen(true);
      return null;
    } finally {
      popupInFlightRef.current = false;
    }
  }, [language, showToast]);

  const closeSignInModal = useCallback(() => {
    setSignInModalOpen(false);
    setSignInError(null);
  }, []);

  const logout = useCallback(async () => {
    await signOutUser();
    setAdminToken(null);
    setMyAppsMap({});
    setAdminAppsMap({});
    showToast(language === 'ur' ? 'سائن آؤٹ ہو گئے۔' : 'Signed out.', 'info');
  }, [language, showToast]);

  // ------------------------------------------------------------------
  // Super Admin Mutations (Branding, Legal & Live Web Ads)
  // ------------------------------------------------------------------
  const saveStoreSettings = useCallback(
    async (settings: StoreSettings) => {
      setStoreSettings(settings);
      try {
        await setDoc(doc(db, 'app_config', 'store_settings'), stripUndefined(settings), { merge: true });
        showToast('Store branding and legal policies saved.', 'success');
      } catch (err) {
        showToast(
          `Updated locally; Firestore write failed (${err instanceof Error ? err.message : 'check firestore.rules'}).`,
          'error'
        );
      }
    },
    [showToast]
  );

  const saveWebAds = useCallback(
    async (ads: WebAdsConfig) => {
      const payload: WebAdsConfig = {
        ...ads,
        updatedAt: new Date().toISOString(),
      };
      setWebAds(payload);
      try {
        await setDoc(doc(db, 'app_config', 'web_ads'), stripUndefined(payload), { merge: true });
        showToast('Web advertising settings synced live to app_config/web_ads.', 'success');
      } catch (err) {
        showToast(
          `Updated locally; Firestore write failed (${err instanceof Error ? err.message : 'check firestore.rules'}).`,
          'error'
        );
      }
    },
    [showToast]
  );

  // ------------------------------------------------------------------
  // Developer Portal Mutations (Strict Firestore Persistence + Real Errors)
  // ------------------------------------------------------------------
  const submitApp = useCallback(
    async (appData: Omit<StoreApp, 'id' | 'createdAt' | 'updatedAt' | 'status'>) => {
      const now = new Date().toISOString();
      const docPayload = stripUndefined({
        ...appData,
        downloadsCount: 0,
        downloadsLabel: '0',
        rating: 0,
        reviewsCount: 0,
        status: 'pending' as const,
        createdAt: now,
        updatedAt: now,
      });

      const ref = await addDoc(collection(db, 'apps'), docPayload);
      const savedApp: StoreApp = { ...docPayload, id: ref.id };

      setOptimisticAppsMap((prev) => ({ ...prev, [ref.id]: savedApp }));
      setMyAppsMap((prev) => ({ ...prev, [ref.id]: savedApp }));
      if (isSuperAdminUser) {
        setAdminAppsMap((prev) => ({ ...prev, [ref.id]: savedApp }));
      }

      showToast(
        language === 'ur'
          ? 'ایپ محفوظ ہو گئی اور سپر ایڈمن کی منظوری کے لیے قطار میں شامل کر دی گئی ہے۔'
          : 'App saved to Firestore and queued for Super Admin approval.',
        'success'
      );
      return ref.id;
    },
    [isSuperAdminUser, language, showToast]
  );

  // Developer edits metadata / logo / screenshots (returns to pending review; never touches real counters)
  const updateAppInfo = useCallback(
    async (
      appId: string,
      patch: Partial<
        Pick<
          StoreApp,
          | 'name'
          | 'nameUr'
          | 'developerName'
          | 'category'
          | 'shortDescription'
          | 'description'
          | 'sizeMb'
          | 'iconUrl'
          | 'screenshots'
          | 'heardFrom'
          | 'hasInAppPurchasesNote'
          | 'privacyMode'
          | 'privacyPolicyUrl'
          | 'privacyFlags'
          | 'releaseNotes'
        >
      >
    ) => {
      if (!firebaseUser) throw new Error('Sign in required.');
      const target = apps.find((a) => a.id === appId);
      const now = new Date().toISOString();
      const payload = stripUndefined({
        ...patch,
        developerUid: firebaseUser.uid,
        status: 'pending' as const,
        updatedAt: now,
      });

      await updateDoc(doc(db, 'apps', appId), payload);

      if (target) {
        const updated: StoreApp = { ...target, ...payload };
        setMyAppsMap((prev) => ({ ...prev, [appId]: updated }));
        if (isSuperAdminUser) {
          setAdminAppsMap((prev) => ({ ...prev, [appId]: updated }));
        }
        setApprovedAppsMap((prev) => {
          const copy = { ...prev };
          delete copy[appId];
          return copy;
        });
      }

      showToast(
        language === 'ur'
          ? 'ایپ کی معلومات اپڈیٹ ہو گئیں اور دوبارہ منظوری کے لیے بھیج دی گئی ہیں۔'
          : 'App details updated and submitted for re-approval.',
        'success'
      );
    },
    [apps, firebaseUser, isSuperAdminUser, language, showToast]
  );

  // Developer replaces old APK URL with a new version (returns to pending; keeps real downloads & reviews)
  const publishNewVersion = useCallback(
    async (
      appId: string,
      versionData: {
        apkDownloadUrl: string;
        versionName: string;
        versionCode: number;
        sizeMb: string;
        releaseNotes: string;
      }
    ) => {
      if (!firebaseUser) throw new Error('Sign in required.');
      const target = apps.find((a) => a.id === appId);
      const now = new Date().toISOString();
      const payload = stripUndefined({
        apkDownloadUrl: versionData.apkDownloadUrl.trim(),
        versionName: versionData.versionName.trim(),
        versionCode: Number(versionData.versionCode),
        sizeMb: versionData.sizeMb.trim() || '—',
        releaseNotes: versionData.releaseNotes.trim(),
        developerUid: firebaseUser.uid,
        status: 'pending' as const,
        updatedAt: now,
      });

      await updateDoc(doc(db, 'apps', appId), payload);

      if (target) {
        const updated: StoreApp = { ...target, ...payload };
        setMyAppsMap((prev) => ({ ...prev, [appId]: updated }));
        if (isSuperAdminUser) {
          setAdminAppsMap((prev) => ({ ...prev, [appId]: updated }));
        }
        setApprovedAppsMap((prev) => {
          const copy = { ...prev };
          delete copy[appId];
          return copy;
        });
      }

      showToast(
        language === 'ur'
          ? 'نیا ورژن اور نیا APK لنک شامل کر دیا گیا ہے۔ منظوری کے لیے قطار میں ہے!'
          : 'New version and APK link saved and queued for approval.',
        'success'
      );
    },
    [apps, firebaseUser, isSuperAdminUser, language, showToast]
  );

  // Logged-in user rates/reviews an app:
  // 1) Public review doc (no email exposed) -> apps/{appId}/reviews/{uid}
  // 2) Private developer feedback doc (with reviewerEmail) -> apps/{appId}/developer_feedback/{uid}
  const submitAppReview = useCallback(
    async (app: StoreApp, rating: number, comment: string) => {
      if (!firebaseUser || !firebaseUser.email) {
        throw new Error('Please sign in with Google to submit a rating and review.');
      }
      const clampedRating = Math.max(1, Math.min(5, Math.round(rating)));
      const now = new Date().toISOString();
      const reviewerName = firebaseUser.displayName || firebaseUser.email.split('@')[0] || 'User';

      const publicReview = {
        appId: app.id,
        reviewerUid: firebaseUser.uid,
        reviewerName,
        rating: clampedRating,
        comment: comment.trim(),
        createdAt: now,
        updatedAt: now,
      };

      const privateFeedback = {
        ...publicReview,
        appName: app.name,
        developerUid: app.developerUid,
        reviewerEmail: firebaseUser.email,
      };

      await setDoc(doc(db, 'apps', app.id, 'reviews', firebaseUser.uid), publicReview);
      await setDoc(doc(db, 'apps', app.id, 'developer_feedback', firebaseUser.uid), privateFeedback);

      showToast(
        language === 'ur'
          ? 'آپ کی ریٹنگ محفوظ ہو گئی اور ای میل کے ساتھ ڈویلپر کو موصول ہو گئی ہے!'
          : 'Rating saved and shared with the app developer.',
        'success'
      );
    },
    [firebaseUser, language, showToast]
  );

  const reviewApp = useCallback(
    async (appId: string, status: 'approved' | 'rejected', rejectionReason?: string) => {
      const now = new Date().toISOString();
      const target = apps.find((a) => a.id === appId);
      const updatePayload = stripUndefined({
        status,
        rejectionReason: rejectionReason || '',
        updatedAt: now,
      });

      await updateDoc(doc(db, 'apps', appId), updatePayload);

      if (target) {
        const updated: StoreApp = { ...target, ...updatePayload };
        setAdminAppsMap((prev) => ({ ...prev, [appId]: updated }));
        if (status === 'approved') {
          setApprovedAppsMap((prev) => ({ ...prev, [appId]: updated }));
        } else {
          setApprovedAppsMap((prev) => {
            const copy = { ...prev };
            delete copy[appId];
            return copy;
          });
        }
      }

      if (status === 'approved' && target && adminToken) {
        try {
          await fetch('/api/versions/sync', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${adminToken}`,
            },
            body: JSON.stringify({
              packageName: target.packageName,
              appName: target.name,
              latestVersionCode: target.versionCode,
              latestVersionName: target.versionName,
              apkDownloadUrl: target.apkDownloadUrl,
              forceUpdate: Boolean(target.forceUpdate),
              releaseNotes: target.releaseNotes || '',
            }),
          });
        } catch {
          // non-blocking sync when running on static hosting
        }
      }

      showToast(status === 'approved' ? 'App approved and published live.' : 'App rejected.', 'success');
    },
    [apps, adminToken, showToast]
  );

  const deleteApp = useCallback(
    async (appId: string) => {
      await deleteDoc(doc(db, 'apps', appId));
      setApprovedAppsMap((prev) => {
        const copy = { ...prev };
        delete copy[appId];
        return copy;
      });
      setMyAppsMap((prev) => {
        const copy = { ...prev };
        delete copy[appId];
        return copy;
      });
      setAdminAppsMap((prev) => {
        const copy = { ...prev };
        delete copy[appId];
        return copy;
      });
      setOptimisticAppsMap((prev) => {
        const copy = { ...prev };
        delete copy[appId];
        return copy;
      });
      showToast(language === 'ur' ? 'ایپ مستقل طور پر حذف کر دی گئی ہے۔' : 'App deleted from Firestore.', 'info');
    },
    [language, showToast]
  );

  // Real download tracking: increments Firestore downloadsCount by EXACTLY +1
  // ONLY for approved apps, and works even for zero-login visitors (enforced in firestore.rules)
  const incrementAppDownload = useCallback(
    async (appId: string) => {
      const target = apps.find((a) => a.id === appId);
      if (!target || target.status !== 'approved') return;

      const nextCount = (target.downloadsCount || 0) + 1;
      setApprovedAppsMap((prev) =>
        prev[appId] ? { ...prev, [appId]: { ...prev[appId], downloadsCount: nextCount } } : prev
      );
      setAdminAppsMap((prev) =>
        prev[appId] ? { ...prev, [appId]: { ...prev[appId], downloadsCount: nextCount } } : prev
      );

      try {
        await updateDoc(doc(db, 'apps', appId), { downloadsCount: increment(1) });
      } catch (err) {
        console.warn('Download counter update skipped:', err);
      }
    },
    [apps]
  );

  return (
    <StoreContext.Provider
      value={{
        language,
        setLanguage,
        firebaseUser,
        profile,
        authLoading,
        isSuperAdminUser,
        loginWithGoogle,
        signInModalOpen,
        signInError,
        clearSignInError,
        closeSignInModal,
        logout,
        apps,
        appsLoading,
        appsError,
        storeSettings,
        webAds,
        toast,
        showToast,
        clearToast,
        adminToken,
        setAdminToken,
        saveStoreSettings,
        saveWebAds,
        submitApp,
        updateAppInfo,
        publishNewVersion,
        submitAppReview,
        reviewApp,
        deleteApp,
        incrementAppDownload,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
