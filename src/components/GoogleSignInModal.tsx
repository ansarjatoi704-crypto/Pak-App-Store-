import React, { useState } from 'react';
import { X, Loader2, ShieldCheck, ExternalLink, AlertCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { signInWithGooglePopup, signInWithGoogleRedirectFallback } from '../lib/firebase';

export function GoogleSignInModal() {
  const {
    signInModalOpen,
    closeSignInModal,
    language,
    storeSettings,
    showToast,
  } = useStore();

  const [busy, setBusy] = useState(false);
  const [popupBlocked, setPopupBlocked] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!signInModalOpen) return null;

  const storeName = language === 'ur' ? storeSettings.storeNameUr : storeSettings.storeNameEn;

  const handlePopupLogin = async () => {
    setBusy(true);
    setErrorMsg(null);
    setPopupBlocked(false);
    try {
      await signInWithGooglePopup();
      showToast(language === 'ur' ? 'کامیابی سے لاگ ان ہو گئے!' : 'Signed in with Google.', 'success');
      closeSignInModal();
    } catch (err) {
      const code = typeof err === 'object' && err && 'code' in err ? String((err as { code: unknown }).code) : '';
      if (code === 'auth/popup-blocked') {
        setPopupBlocked(true);
        setErrorMsg(
          language === 'ur'
            ? 'آپ کے براؤزر نے پاپ اپ بلاک کر دیا ہے۔ نیچے متبادل بٹن استعمال کریں یا پاپ اپ کی اجازت دیں۔'
            : 'Your browser blocked the sign-in popup. Allow popups for this site or use the redirect fallback below.'
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setErrorMsg(
          language === 'ur'
            ? 'سائن ان پاپ اپ بند کر دیا گیا۔ دوبارہ کوشش کریں۔'
            : 'Sign-in popup was closed before completing. Click below to try again.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMsg(
          'This domain is not yet authorized in Firebase Authentication → Settings → Authorized domains.'
        );
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Google Sign-In failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRedirectFallback = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await signInWithGoogleRedirectFallback();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Redirect sign-in failed.');
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-signin-title"
      className="fixed inset-0 z-[80] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) closeSignInModal();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-sm p-6 sm:p-7 space-y-5 text-slate-900">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-emerald-700" />
            </div>
            <div>
              <h2 id="google-signin-title" className="font-display text-lg font-extrabold text-slate-900">
                {language === 'ur' ? 'سائن ان / لاگ ان' : 'Sign In / Login'}
              </h2>
              <p className="text-xs text-slate-500">{storeName}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={closeSignInModal}
            aria-label="Close sign in dialog"
            className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          {language === 'ur'
            ? 'یہ پاپ اپ ونڈو آپ کو ویب سائٹ چھوڑے بغیر محفوظ طریقے سے گوگل اکاؤنٹ کے ذریعے سائن ان کروائے گی۔'
            : 'Sign in directly inside a centered Google popup without leaving this page. Regular app downloads require zero login.'}
        </p>

        {errorMsg && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex items-start gap-2 text-xs text-amber-900">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="space-y-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handlePopupLogin()}
            className="w-full h-11 px-4 rounded-xl bg-emerald-700 text-white text-sm font-bold hover:bg-emerald-800 disabled:opacity-60 transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
          >
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <svg className="w-4 h-4 shrink-0 bg-white rounded-full p-0.5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
            )}
            <span>{language === 'ur' ? 'گوگل پاپ اپ سے جاری رکھیں' : 'Continue with Google Popup'}</span>
          </button>

          {popupBlocked && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleRedirectFallback()}
              className="w-full h-10 px-4 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>{language === 'ur' ? 'متبادل ری ڈائریکٹ لاگ ان استعمال کریں' : 'Use Redirect Fallback Instead'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
