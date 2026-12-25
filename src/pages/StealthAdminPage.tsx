import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldAlert,
  Lock,
  ExternalLink,
  Loader2,
  FileText,
  Package,
  Megaphone,
  Save,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { StoreSettings, WebAdsConfig } from '../types';

const STATIC_ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL || 'aloneroot00@gmail.com')
  .trim()
  .toLowerCase();

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function StealthAdminPage() {
  const {
    firebaseUser,
    profile,
    loginWithGoogle,
    logout,
    adminToken,
    setAdminToken,
    storeSettings,
    saveStoreSettings,
    webAds,
    saveWebAds,
    apps,
    appsError,
    reviewApp,
    deleteApp,
    showToast,
  } = useStore();

  const [pinInput, setPinInput] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinStatus, setPinStatus] = useState<{
    hasEnvPin: boolean;
    pinClaimed: boolean;
    ready: boolean;
    mode: 'server' | 'static_firestore';
  } | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'ads' | 'apps' | 'branding_legal'>('apps');
  const [appFilter, setAppFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  const [adsDraft, setAdsDraft] = useState<WebAdsConfig>(webAds);
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(storeSettings);

  useEffect(() => setAdsDraft(webAds), [webAds]);
  useEffect(() => setSettingsDraft(storeSettings), [storeSettings]);

  useEffect(() => {
    let active = true;
    const detectMode = async () => {
      try {
        const res = await fetch('/api/admin/status');
        if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
          const d = await res.json();
          if (active) setPinStatus({ ...d, mode: 'server' });
          return;
        }
      } catch {
        // Static SPA hosting (Netlify) — use Firestore-backed PIN verification
      }

      try {
        const snap = await getDoc(doc(db, 'app_config', 'admin_security'));
        const claimed = snap.exists() && Boolean(snap.data()?.pinHash && snap.data()?.salt);
        if (active) {
          setPinStatus({
            hasEnvPin: false,
            pinClaimed: claimed,
            ready: claimed,
            mode: 'static_firestore',
          });
        }
      } catch {
        if (active) {
          setPinStatus({
            hasEnvPin: false,
            pinClaimed: false,
            ready: false,
            mode: 'static_firestore',
          });
        }
      }
    };
    void detectMode();
    return () => {
      active = false;
    };
  }, [firebaseUser]);

  const handleVerifyLock = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!firebaseUser?.email) {
      setAuthError('Complete Step 1: Google Sign-In first.');
      return;
    }
    if (!/^\d{6}$/.test(pinInput)) {
      setAuthError('Security PIN must be exactly 6 numeric digits.');
      return;
    }

    setVerifying(true);
    try {
      const needsFirstRunClaim = pinStatus && !pinStatus.hasEnvPin && !pinStatus.pinClaimed;
      if (needsFirstRunClaim && pinInput !== confirmPin) {
        setAuthError('PIN confirmation does not match.');
        return;
      }

      // 1. Prefer server API when running with Express server.ts
      if (pinStatus?.mode !== 'static_firestore') {
        const endpoint = needsFirstRunClaim ? '/api/admin/claim-pin' : '/api/admin/verify-session';
        const resp = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: firebaseUser.email,
            pin: pinInput,
          }),
        });
        if (resp.headers.get('content-type')?.includes('application/json')) {
          const data = await resp.json();
          if (!resp.ok) {
            setAuthError(data.error || 'Dual-lock verification failed.');
            return;
          }
          setAdminToken(data.token);
          setPinInput('');
          setConfirmPin('');
          showToast('Super Admin dual-lock verified.', 'success');
          return;
        }
      }

      // 2. Standalone Netlify SPA Mode: Firebase Auth email + Firestore salted SHA-256 PIN
      const emailMatches =
        firebaseUser.email.trim().toLowerCase() === STATIC_ADMIN_EMAIL || profile?.role === 'admin';
      if (!emailMatches) {
        setAuthError('Access denied: Google account email is not authorized as Super Admin.');
        return;
      }

      const secRef = doc(db, 'app_config', 'admin_security');
      const snap = await getDoc(secRef);
      if (!snap.exists() || !snap.data()?.pinHash || !snap.data()?.salt) {
        const saltBytes = crypto.getRandomValues(new Uint8Array(16));
        const salt = Array.from(saltBytes)
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
        const pinHash = await sha256Hex(`${salt}:${pinInput}`);
        await setDoc(secRef, {
          salt,
          pinHash,
          ownerEmail: firebaseUser.email.trim().toLowerCase(),
          updatedAt: new Date().toISOString(),
        });
        setPinStatus({ hasEnvPin: false, pinClaimed: true, ready: true, mode: 'static_firestore' });
      } else {
        const { salt, pinHash } = snap.data() as { salt: string; pinHash: string };
        const candidateHash = await sha256Hex(`${salt}:${pinInput}`);
        if (candidateHash !== pinHash) {
          setAuthError('Invalid 6-digit Security PIN.');
          return;
        }
      }

      setAdminToken(`spa-${crypto.randomUUID()}`);
      setPinInput('');
      setConfirmPin('');
      showToast('Super Admin dual-lock verified.', 'success');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Verification request failed.');
    } finally {
      setVerifying(false);
    }
  };

  const pendingApps = useMemo(() => apps.filter((a) => a.status === 'pending'), [apps]);
  const approvedApps = useMemo(() => apps.filter((a) => a.status === 'approved'), [apps]);
  const rejectedApps = useMemo(() => apps.filter((a) => a.status === 'rejected'), [apps]);

  const visibleApps = useMemo(() => {
    switch (appFilter) {
      case 'pending':
        return pendingApps;
      case 'approved':
        return approvedApps;
      case 'rejected':
        return rejectedApps;
      case 'all':
        return apps;
    }
  }, [appFilter, apps, pendingApps, approvedApps, rejectedApps]);

  const handleReview = async (appId: string, status: 'approved' | 'rejected', reason?: string) => {
    setActionBusyId(appId);
    try {
      await reviewApp(appId, status, reason);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update app status in Firestore.', 'error');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDelete = async (appId: string) => {
    setActionBusyId(appId);
    try {
      await deleteApp(appId);
      setConfirmDeleteId(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete app from Firestore.', 'error');
    } finally {
      setActionBusyId(null);
    }
  };

  // Dual-Lock Gate Screen
  if (!adminToken) {
    const isClaimMode = Boolean(pinStatus && !pinStatus.hasEnvPin && !pinStatus.pinClaimed);
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-900/60 border border-emerald-700/60 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-white">Restricted Vault Console</h1>
              <p className="text-xs text-slate-400">Dual-Lock Authentication Required</p>
            </div>
          </div>

          {/* Step 1: Google Sign-In */}
          <div className="space-y-2 pb-5 border-b border-slate-800">
            <div className="text-xs font-semibold text-slate-300">Step 1: Whitelisted Google Account</div>
            {firebaseUser ? (
              <div className="flex items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2.5 text-xs">
                <span className="font-mono-num text-emerald-400 truncate">{firebaseUser.email}</span>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="text-slate-400 hover:text-white shrink-0 cursor-pointer"
                >
                  Change
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void loginWithGoogle()}
                className="w-full py-2.5 rounded-lg bg-white text-slate-900 text-xs font-bold hover:bg-slate-200 cursor-pointer"
              >
                Verify via Google Sign-In
              </button>
            )}
          </div>

          {/* Step 2: 6-digit Security PIN */}
          <form onSubmit={handleVerifyLock} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-400" />
                <span>
                  {isClaimMode
                    ? 'Step 2: First-Run Security PIN Setup (6 Digits)'
                    : 'Step 2: Enter 6-Digit Security PIN'}
                </span>
              </label>
              {isClaimMode && (
                <p className="text-[11px] text-amber-300">
                  First-run setup: choose a 6-digit PIN saved securely in app_config/admin_security.
                </p>
              )}
            </div>

            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              required
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••••"
              className="w-full h-11 px-4 rounded-lg bg-slate-950 border border-slate-700 text-center font-mono-num text-xl tracking-[0.4em] text-white focus:outline-none focus:border-emerald-500"
            />

            {isClaimMode && (
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                required
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Confirm PIN"
                className="w-full h-11 px-4 rounded-lg bg-slate-950 border border-slate-700 text-center font-mono-num text-lg tracking-[0.3em] text-white focus:outline-none focus:border-emerald-500"
              />
            )}

            {authError && (
              <div className="rounded-lg bg-rose-950/60 border border-rose-800 px-3 py-2 text-xs text-rose-200">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={!firebaseUser || verifying}
              className="w-full py-3 rounded-lg bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-500 disabled:opacity-40 cursor-pointer flex items-center justify-center gap-2"
            >
              {verifying && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isClaimMode ? 'Set PIN & Unlock Vault' : 'Unlock Super Admin Console'}</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Admin Top Header */}
      <header className="bg-slate-900 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldAlert className="w-5 h-5 text-emerald-400" />
          <div>
            <h1 className="font-display text-base font-bold">{storeSettings.storeNameEn} — Super Admin Console</h1>
            <p className="text-[11px] text-slate-400 font-mono-num">
              {firebaseUser?.email} · Firestore role: {profile?.role || 'admin'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setAdminToken(null)}
          className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold cursor-pointer"
        >
          Lock Session
        </button>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {appsError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-2.5 text-xs text-rose-900">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{appsError}</span>
          </div>
        )}

        {/* Clean Directory KPI Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Web Advertising Status</div>
            <div
              className={`font-display text-xl font-extrabold mt-1 ${
                webAds.enabled ? 'text-emerald-700' : 'text-slate-500'
              }`}
            >
              {webAds.enabled ? 'Active (Live)' : 'Paused (Off)'}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Published Free Apps</div>
            <div className="font-mono-num text-xl font-extrabold text-slate-900 mt-1">{approvedApps.length}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Pending Apps Queue</div>
            <div className="font-mono-num text-xl font-extrabold text-amber-700 mt-1">{pendingApps.length}</div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-slate-200 pb-2">
          {[
            { id: 'apps' as const, label: `Pending Apps (${pendingApps.length})`, icon: Package },
            { id: 'ads' as const, label: 'Ads & Monetization', icon: Megaphone },
            { id: 'branding_legal' as const, label: 'Store Branding & Legal', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  activeTab === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: Apps Queue & Full Directory Management */}
        {activeTab === 'apps' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'pending', label: `Pending (${pendingApps.length})` },
                  { id: 'approved', label: `Approved (${approvedApps.length})` },
                  { id: 'rejected', label: `Rejected (${rejectedApps.length})` },
                  { id: 'all', label: `All (${apps.length})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setAppFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    appFilter === f.id
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {visibleApps.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
                No {appFilter === 'all' ? '' : `${appFilter} `}apps found in Firestore.
              </div>
            ) : (
              visibleApps.map((app) => {
                const isBusy = actionBusyId === app.id;
                return (
                  <div key={app.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-4 min-w-0">
                        {app.iconUrl ? (
                          <img
                            src={app.iconUrl}
                            alt={app.name}
                            className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                            <Package className="w-6 h-6" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-base text-slate-900 truncate">{app.name}</h3>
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
                          <p className="text-xs text-slate-500 font-mono-num">
                            {app.packageName} · v{app.versionName} · {(app.downloadsCount || 0).toLocaleString()} downloads · by {app.developerName}
                          </p>
                          <p className="text-xs text-slate-600 mt-1">
                            Consent recorded: {app.consentAcceptedAt}
                            {app.heardFrom ? ` · Found via: ${app.heardFrom}` : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <a
                          href={app.apkDownloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                        >
                          <span>Test APK</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        {app.status !== 'approved' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleReview(app.id, 'approved')}
                            className="px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                          >
                            Approve & Publish
                          </button>
                        )}
                        {app.status === 'pending' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleReview(app.id, 'rejected', 'Policy or security check failed.')}
                            className="px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
                          >
                            Reject
                          </button>
                        )}
                        {confirmDeleteId === app.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDelete(app.id)}
                              className="px-3 py-2 rounded-lg bg-rose-700 text-white text-xs font-bold hover:bg-rose-800 cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(app.id)}
                            title="Delete app from Firestore"
                            className="px-2.5 py-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 inline-flex items-center gap-1 text-xs font-semibold cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </div>
                    {app.securityReport && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-xl p-4">
                        <div>
                          <strong>VirusTotal:</strong> {app.securityReport.virusTotal.status} —{' '}
                          {app.securityReport.virusTotal.summary}
                        </div>
                        <div>
                          <strong>Gemini Guard:</strong> {app.securityReport.geminiGuard.verdict} (Risk{' '}
                          {app.securityReport.geminiGuard.riskScore}/100) — {app.securityReport.geminiGuard.summary}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: Ads & Monetization (app_config/web_ads) */}
        {activeTab === 'ads' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void saveWebAds(adsDraft);
            }}
            className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Web Advertising Controller (app_config/web_ads)
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Paste Adsterra, AdSense, or Monetag snippets. 320×50 atOptions banners run in isolated unsandboxed
                  frames so multiple banners on the same page track impressions accurately without colliding.
                </p>
              </div>
              <label className="inline-flex items-center gap-3 cursor-pointer shrink-0 select-none bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5">
                <span className="text-xs font-bold text-slate-800">
                  Master Ads: {adsDraft.enabled ? 'ON' : 'OFF'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={adsDraft.enabled}
                  onClick={() => setAdsDraft((prev) => ({ ...prev, enabled: !prev.enabled }))}
                  className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${
                    adsDraft.enabled ? 'bg-emerald-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-white shadow transform transition-transform absolute top-1 ${
                      adsDraft.enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </label>
            </div>

            <div className="space-y-5">
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1.5">
                  1. Top Banner Ad Code (Home Page — below hero)
                </label>
                <textarea
                  rows={3}
                  value={adsDraft.topBannerCode}
                  onChange={(e) => setAdsDraft({ ...adsDraft, topBannerCode: e.target.value })}
                  className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50 text-xs font-mono-num focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1.5">
                  2. In-Feed Native Ad Code (Home Page — between rows of app cards)
                </label>
                <textarea
                  rows={3}
                  value={adsDraft.inFeedCode}
                  onChange={(e) => setAdsDraft({ ...adsDraft, inFeedCode: e.target.value })}
                  className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50 text-xs font-mono-num focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1.5">
                  3. App Details Top Ad Code (Below Download / Share buttons)
                </label>
                <textarea
                  rows={3}
                  value={adsDraft.appDetailsCode}
                  onChange={(e) => setAdsDraft({ ...adsDraft, appDetailsCode: e.target.value })}
                  className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50 text-xs font-mono-num focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1.5">
                  4. App Details Bottom Ad Code (Below About & Security section)
                </label>
                <textarea
                  rows={3}
                  value={adsDraft.appDetailsBottomCode || ''}
                  onChange={(e) => setAdsDraft({ ...adsDraft, appDetailsBottomCode: e.target.value })}
                  placeholder="Optional separate Adsterra Native Banner / AdSense snippet"
                  className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50 text-xs font-mono-num placeholder:text-slate-400 focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1.5">
                  5. Privacy & Legal Pages Top Ad Code
                </label>
                <textarea
                  rows={3}
                  value={adsDraft.privacyBannerCode}
                  onChange={(e) => setAdsDraft({ ...adsDraft, privacyBannerCode: e.target.value })}
                  className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50 text-xs font-mono-num focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1.5">
                  6. Footer / Bottom Banner Ad Code (Home, Developer Portal & Legal pages)
                </label>
                <textarea
                  rows={3}
                  value={adsDraft.bottomBannerCode || ''}
                  onChange={(e) => setAdsDraft({ ...adsDraft, bottomBannerCode: e.target.value })}
                  placeholder="Optional separate 320×50 or responsive banner snippet"
                  className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50 text-xs font-mono-num placeholder:text-slate-400 focus:bg-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-2">
              <span className="text-[11px] text-slate-500 font-mono-num">
                {webAds.updatedAt ? `Last synced: ${webAds.updatedAt}` : 'Not synced yet'}
              </span>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-bold hover:bg-emerald-800 inline-flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save & Sync Live Ads</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: Store Branding & Footer Legal Editor */}
        {activeTab === 'branding_legal' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void saveStoreSettings(settingsDraft);
            }}
            className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6"
          >
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">Store Branding</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Store Name (English)</label>
                  <input
                    value={settingsDraft.storeNameEn}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, storeNameEn: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Store Name (Urdu)</label>
                  <input
                    dir="rtl"
                    value={settingsDraft.storeNameUr}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, storeNameUr: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-6 border-t border-slate-200">
              <h2 className="font-display text-lg font-bold text-slate-900">Footer Legal Documents (English & Urdu)</h2>
              <div className="space-y-3">
                <label className="text-xs font-bold text-slate-700 block">Privacy Policy (English)</label>
                <textarea
                  rows={4}
                  value={settingsDraft.privacyPolicyEn}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, privacyPolicyEn: e.target.value })}
                  className="w-full p-3 rounded-lg border border-slate-300 text-xs"
                />
                <label className="text-xs font-bold text-slate-700 block">Terms & Developer Liability (English)</label>
                <textarea
                  rows={4}
                  value={settingsDraft.termsEn}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, termsEn: e.target.value })}
                  className="w-full p-3 rounded-lg border border-slate-300 text-xs"
                />
                <label className="text-xs font-bold text-slate-700 block">Free Directory & Ad Policy (English)</label>
                <textarea
                  rows={4}
                  value={settingsDraft.advertisingPolicyEn}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, advertisingPolicyEn: e.target.value })}
                  className="w-full p-3 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-bold hover:bg-emerald-800 cursor-pointer"
            >
              Save Branding & Legal Policies
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
