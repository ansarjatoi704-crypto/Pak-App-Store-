import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  addDoc,
  onSnapshot,
  increment,
} from 'firebase/firestore';
import {
  auth,
  db,
  checkGoogleRedirectResult,
  signOutUser,
} from '../lib/firebase';
import { DEFAULT_STORE_SETTINGS, DEFAULT_WEB_ADS, INITIAL_APPS } from '../data/catalogDefaults';
import type {
  Language,
  StoreApp,
  StoreSettings,
  UserProfile,
  WebAdsConfig,
} from '../types';

interface StoreContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  authLoading: boolean;
  loginWithGoogle: () => Promise<FirebaseUser | null>;
  signInModalOpen: boolean;
  closeSignInModal: () => void;
  logout: () => Promise<void>;
  apps: StoreApp[];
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
  reviewApp: (appId: string, status: 'approved' | 'rejected', rejectionReason?: string) => Promise<void>;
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

  const [apps, setApps] = useState<StoreApp[]>(INITIAL_APPS);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [webAds, setWebAds] = useState<WebAdsConfig>(DEFAULT_WEB_ADS);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
  }, []);

  const clearToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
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

  // 1. Firebase Auth listener + Redirect fallback handler + Automatic Super Admin role bootstrap
  useEffect(() => {
    void checkGoogleRedirectResult()
      .then((res) => {
        if (res?.user) {
          showToast('Signed in with Google.', 'success');
        }
      })
      .catch(() => {
        // ignore if no redirect occurred
      });

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setAuthLoading(false);
        return;
      }

      let isAdminEmail = false;
      const staticAdminEmail = (import.meta.env.VITE_ADMIN_EMAIL || 'aloneroot00@gmail.com')
        .trim()
        .toLowerCase();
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
        if (!checkedByServer && user.emailVerified) {
          isAdminEmail = user.email.trim().toLowerCase() === staticAdminEmail;
        }
      }

      const targetRole: 'user' | 'admin' = isAdminEmail ? 'admin' : 'user';
      const fallbackProfile: UserProfile = {
        uid: user.uid,
        email: user.email || '',
        displayName: user.displayName || user.email?.split('@')[0] || 'Developer',
        photoURL: user.photoURL || undefined,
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

          // Automatically bootstrap role: "admin" in Firestore for ADMIN_EMAIL (no manual editing needed)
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
          await setDoc(userRef, fallbackProfile);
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
            privacyBannerCode: data.privacyBannerCode?.trim()
              ? data.privacyBannerCode
              : DEFAULT_WEB_ADS.privacyBannerCode,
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

  // 3. Real-time Firestore listener for apps catalog
  useEffect(() => {
    const appsCol = collection(db, 'apps');
    const unsubApps = onSnapshot(
      appsCol,
      (snap) => {
        if (snap.empty) {
          setApps(INITIAL_APPS);
          return;
        }
        const liveApps: StoreApp[] = snap.docs.map((d) => ({
          ...(d.data() as Omit<StoreApp, 'id'>),
          id: d.id,
        }));
        const liveSlugs = new Set(liveApps.map((a) => a.slug));
        const merged = [...liveApps, ...INITIAL_APPS.filter((a) => !liveSlugs.has(a.slug))];
        setApps(merged);
      },
      () => {
        setApps(INITIAL_APPS);
      }
    );
    return () => unsubApps();
  }, []);

  // ------------------------------------------------------------------
  // Auth Actions
  // ------------------------------------------------------------------
  // Opens the clean centered in-app Google Sign-In modal (signInWithPopup primary flow)
  const loginWithGoogle = useCallback(async () => {
    setSignInModalOpen(true);
    return auth.currentUser;
  }, []);

  const closeSignInModal = useCallback(() => {
    setSignInModalOpen(false);
  }, []);

  const logout = useCallback(async () => {
    await signOutUser();
    setAdminToken(null);
    showToast('Signed out.', 'info');
  }, [showToast]);

  // ------------------------------------------------------------------
  // Super Admin Mutations (Branding, Legal & Live Web Ads)
  // ------------------------------------------------------------------
  const saveStoreSettings = useCallback(
    async (settings: StoreSettings) => {
      setStoreSettings(settings);
      try {
        await setDoc(doc(db, 'app_config', 'store_settings'), settings, { merge: true });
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
        await setDoc(doc(db, 'app_config', 'web_ads'), payload, { merge: true });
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
  // Developer Portal Mutations
  // ------------------------------------------------------------------
  const submitApp = useCallback(
    async (appData: Omit<StoreApp, 'id' | 'createdAt' | 'updatedAt' | 'status'>) => {
      const now = new Date().toISOString();
      const docPayload = {
        ...appData,
        status: 'pending' as const,
        createdAt: now,
        updatedAt: now,
      };
      try {
        const ref = await addDoc(collection(db, 'apps'), docPayload);
        showToast('App passed security check and entered the Admin review queue.', 'success');
        return ref.id;
      } catch (err) {
        const localId = `pending-${Date.now()}`;
        setApps((prev) => [{ ...docPayload, id: localId }, ...prev]);
        showToast(
          `Queued locally; deploy firestore.rules to persist (${err instanceof Error ? err.message : 'permission'}).`,
          'info'
        );
        return localId;
      }
    },
    [showToast]
  );

  const reviewApp = useCallback(
    async (appId: string, status: 'approved' | 'rejected', rejectionReason?: string) => {
      const now = new Date().toISOString();
      const target = apps.find((a) => a.id === appId);
      setApps((prev) =>
        prev.map((a) =>
          a.id === appId ? { ...a, status, rejectionReason: rejectionReason || '', updatedAt: now } : a
        )
      );
      try {
        await updateDoc(doc(db, 'apps', appId), {
          status,
          rejectionReason: rejectionReason || '',
          updatedAt: now,
        });
      } catch (err) {
        console.warn('Firestore app review warning:', err);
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
          // non-blocking sync
        }
      }

      showToast(status === 'approved' ? 'App approved and published live.' : 'App rejected.', 'success');
    },
    [apps, adminToken, showToast]
  );

  const incrementAppDownload = useCallback(
    async (appId: string) => {
      setApps((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, downloadsCount: (a.downloadsCount || 0) + 1 } : a))
      );
      if (!firebaseUser) return;
      try {
        await updateDoc(doc(db, 'apps', appId), { downloadsCount: increment(1) });
      } catch {
        // non-blocking
      }
    },
    [firebaseUser]
  );

  return (
    <StoreContext.Provider
      value={{
        language,
        setLanguage,
        firebaseUser,
        profile,
        authLoading,
        loginWithGoogle,
        signInModalOpen,
        closeSignInModal,
        logout,
        apps,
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
        reviewApp,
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
