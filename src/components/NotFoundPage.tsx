import React from 'react';
import { useStore } from '../context/StoreContext';

interface NotFoundPageProps {
  onNavigate: (path: string) => void;
}

export function NotFoundPage({ onNavigate }: NotFoundPageProps) {
  const { language } = useStore();
  return (
    <div className="min-h-[65vh] flex flex-col items-center justify-center px-6 py-20 text-center">
      <div className="font-mono-num text-6xl font-bold text-slate-300 mb-3">404</div>
      <h1 className="font-display text-2xl font-bold text-slate-900 mb-2">
        {language === 'ur' ? 'صفحہ نہیں ملا' : 'Page Not Found'}
      </h1>
      <p className="text-sm text-slate-600 max-w-md mb-6">
        {language === 'ur'
          ? 'آپ جو صفحہ تلاش کر رہے ہیں وہ موجود نہیں ہے یا منتقل کر دیا گیا ہے۔'
          : 'The page you requested does not exist or has been moved.'}
      </p>
      <button
        type="button"
        onClick={() => onNavigate('/')}
        className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors cursor-pointer"
      >
        {language === 'ur' ? 'ہوم پیج پر واپس جائیں' : 'Return to Storefront'}
      </button>
    </div>
  );
}
