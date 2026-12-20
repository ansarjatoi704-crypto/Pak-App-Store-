import React, { useMemo } from 'react';
import { useStore } from '../context/StoreContext';
import { COPY } from '../lib/i18n';

export type AdSlotType = 'top' | 'inFeed' | 'appDetails' | 'privacy';

interface AdBannerSlotProps {
  slot: AdSlotType;
  className?: string;
}

const SLOT_META: Record<AdSlotType, { title: string; sizeHint: string; minHeight: number }> = {
  top: { title: 'Top Banner Ad Slot (AdSense / Adsterra / Monetag)', sizeHint: '728 × 90', minHeight: 96 },
  inFeed: { title: 'In-Feed Sponsored Banner Slot', sizeHint: 'Responsive', minHeight: 96 },
  appDetails: { title: 'App Details Display Ad Slot', sizeHint: 'Responsive', minHeight: 96 },
  privacy: { title: 'Privacy Page Header Banner Slot', sizeHint: 'Responsive', minHeight: 90 },
};

export function AdBannerSlot({ slot, className = '' }: AdBannerSlotProps) {
  const { webAds, language } = useStore();
  const t = COPY[language];

  const rawCode = useMemo(() => {
    if (!webAds.enabled) return '';
    switch (slot) {
      case 'top':
        return webAds.topBannerCode.trim();
      case 'inFeed':
        return webAds.inFeedCode.trim();
      case 'appDetails':
        return webAds.appDetailsCode.trim();
      case 'privacy':
        return webAds.privacyBannerCode.trim();
    }
  }, [webAds, slot]);

  // Isolated sandboxed iframe document so AdSense/Adsterra/Monetag scripts execute cleanly
  // without access to the host origin DOM, Firebase auth state, or Admin session tokens.
  const srcDoc = useMemo(() => {
    if (!rawCode) return '';
    return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        background: transparent;
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 100%;
        width: 100%;
        overflow: hidden;
        font-family: system-ui, -apple-system, sans-serif;
      }
      img, iframe { max-width: 100%; height: auto; }
    </style>
  </head>
  <body>${rawCode}</body>
</html>`;
  }, [rawCode]);

  if (!webAds.enabled) return null;

  const meta = SLOT_META[slot];

  return (
    <aside
      aria-label="Advertisement"
      className={`w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 ${className}`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-medium tracking-wide text-slate-400">
          {t.advertisement}
        </span>
        {!rawCode && (
          <span className="text-[10px] font-mono-num text-slate-400">{meta.sizeHint}</span>
        )}
      </div>

      {rawCode ? (
        <iframe
          title={`Advertisement - ${slot}`}
          srcDoc={srcDoc}
          sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="no-referrer"
          loading="lazy"
          style={{ minHeight: `${meta.minHeight}px` }}
          className="w-full border-0 rounded-lg bg-white"
        />
      ) : (
        <div
          style={{ minHeight: `${Math.max(64, meta.minHeight - 24)}px` }}
          className="w-full rounded-lg border border-dashed border-slate-300 bg-white/70 flex items-center justify-center px-4 text-center"
        >
          <span className="text-xs text-slate-500">{meta.title}</span>
        </div>
      )}
    </aside>
  );
}
