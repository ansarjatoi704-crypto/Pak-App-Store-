import React, { useEffect, useMemo, useRef } from 'react';
import { useStore } from '../context/StoreContext';
import { COPY } from '../lib/i18n';

export type AdSlotType = 'top' | 'inFeed' | 'appDetails' | 'privacy';

interface AdBannerSlotProps {
  slot: AdSlotType;
  className?: string;
}

const SLOT_META: Record<AdSlotType, { title: string; minHeight: number }> = {
  top: { title: 'Top Banner Ad Slot (320 × 50)', minHeight: 54 },
  inFeed: { title: 'In-Feed Native Banner Slot', minHeight: 90 },
  appDetails: { title: 'App Details Display Ad Slot (320 × 50)', minHeight: 54 },
  privacy: { title: 'Privacy Page Native Banner Slot', minHeight: 90 },
};

/**
 * Renders live Super Admin-managed Adsterra / AdSense / Monetag ad snippets
 * inside a responsive, centered container without iframe sandbox restrictions
 * so external ad scripts (e.g. bauval.org) and impression pixels execute accurately.
 * Note: Snippets originate exclusively from app_config/web_ads, writable only by role == 'admin'.
 */
export function AdBannerSlot({ slot, className = '' }: AdBannerSlotProps) {
  const { webAds, language } = useStore();
  const t = COPY[language];
  const containerRef = useRef<HTMLDivElement | null>(null);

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

  useEffect(() => {
    const host = containerRef.current;
    if (!host) return;

    // Clear previous render cleanly on slot/code changes
    host.innerHTML = '';

    if (!webAds.enabled || !rawCode) return;

    // Parse admin snippet into a detached fragment and re-create <script> tags
    // so inline configs (e.g. atOptions) and external src scripts execute in exact order.
    const template = document.createElement('template');
    template.innerHTML = rawCode;
    const nodes = Array.from(template.content.childNodes);

    for (const node of nodes) {
      if (node.nodeName.toLowerCase() === 'script') {
        const orig = node as HTMLScriptElement;
        const script = document.createElement('script');
        for (const attr of Array.from(orig.attributes)) {
          script.setAttribute(attr.name, attr.value);
        }
        if (orig.textContent) {
          script.textContent = orig.textContent;
        }
        host.appendChild(script);
      } else {
        host.appendChild(node.cloneNode(true));
      }
    }

    return () => {
      host.innerHTML = '';
    };
  }, [webAds.enabled, rawCode]);

  if (!webAds.enabled) return null;

  const meta = SLOT_META[slot];

  return (
    <aside
      aria-label="Advertisement"
      className={`w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 ${className}`}
    >
      <div className="flex items-center justify-center mb-2">
        <span className="text-[11px] font-medium tracking-wide text-slate-400">
          {t.advertisement}
        </span>
      </div>

      {rawCode ? (
        <div
          ref={containerRef}
          style={{ minHeight: `${meta.minHeight}px` }}
          className="w-full flex flex-col items-center justify-center overflow-x-auto text-center"
        />
      ) : (
        <div
          style={{ minHeight: `${meta.minHeight}px` }}
          className="w-full rounded-lg border border-dashed border-slate-300 bg-white/70 flex items-center justify-center px-4 text-center"
        >
          <span className="text-xs text-slate-500">{meta.title}</span>
        </div>
      )}
    </aside>
  );
}
