import React, { useEffect, useMemo, useRef } from 'react';
import { useStore } from '../context/StoreContext';
import { COPY } from '../lib/i18n';

export type AdSlotType =
  | 'top'
  | 'inFeed'
  | 'appDetails'
  | 'appDetailsBottom'
  | 'privacy'
  | 'bottom';

interface AdBannerSlotProps {
  slot: AdSlotType;
  className?: string;
}

const SLOT_META: Record<AdSlotType, { title: string; minHeight: number }> = {
  top: { title: 'Top Banner Ad Slot (320 × 50)', minHeight: 54 },
  inFeed: { title: 'In-Feed Native Banner Slot', minHeight: 90 },
  appDetails: { title: 'App Details Display Ad Slot (320 × 50)', minHeight: 54 },
  appDetailsBottom: { title: 'App Details Bottom Banner Slot', minHeight: 90 },
  privacy: { title: 'Privacy Page Native Banner Slot', minHeight: 90 },
  bottom: { title: 'Footer Banner Ad Slot (320 × 50)', minHeight: 54 },
};

/**
 * Renders live Super Admin-managed Adsterra / AdSense / Monetag ad snippets
 * inside responsive, centered containers with zero sandbox restrictions so
 * external scripts (e.g. bauval.org) and impression pixels track accurately.
 *
 * For Adsterra `atOptions` 320×50 banner tags, we mount an unsandboxed per-slot
 * frame (no sandbox attribute) so multiple banners on the same page never
 * overwrite each other's `window.atOptions` global.
 */
export function AdBannerSlot({ slot, className = '' }: AdBannerSlotProps) {
  const { webAds, language } = useStore();
  const t = COPY[language];
  const containerRef = useRef<HTMLDivElement | null>(null);

  const rawCode = useMemo(() => {
    if (!webAds.enabled) return '';
    switch (slot) {
      case 'top':
        return (webAds.topBannerCode || '').trim();
      case 'inFeed':
        return (webAds.inFeedCode || '').trim();
      case 'appDetails':
        return (webAds.appDetailsCode || '').trim();
      case 'appDetailsBottom':
        return (webAds.appDetailsBottomCode || webAds.inFeedCode || '').trim();
      case 'privacy':
        return (webAds.privacyBannerCode || '').trim();
      case 'bottom':
        return (webAds.bottomBannerCode || webAds.topBannerCode || '').trim();
    }
  }, [webAds, slot]);

  useEffect(() => {
    const host = containerRef.current;
    if (!host) return;

    host.innerHTML = '';

    if (!webAds.enabled || !rawCode) return;

    // Isolate `atOptions` banner units inside an unsandboxed frame so multiple
    // 320×50 banners can run concurrently on the same page without clobbering globals.
    if (/\batOptions\b/.test(rawCode)) {
      const widthMatch = rawCode.match(/['"]?width['"]?\s*:\s*(\d+)/i);
      const heightMatch = rawCode.match(/['"]?height['"]?\s*:\s*(\d+)/i);
      const frameW = widthMatch ? Number(widthMatch[1]) : 320;
      const frameH = heightMatch ? Number(heightMatch[1]) : 50;

      const iframe = document.createElement('iframe');
      iframe.title = SLOT_META[slot].title;
      iframe.width = String(frameW);
      iframe.height = String(frameH);
      iframe.style.border = '0';
      iframe.style.overflow = 'hidden';
      iframe.style.maxWidth = '100%';
      iframe.style.display = 'block';
      iframe.style.margin = '0 auto';
      iframe.setAttribute('scrolling', 'no');
      host.appendChild(iframe);

      const frameDoc = iframe.contentDocument || iframe.contentWindow?.document;
      if (frameDoc) {
        frameDoc.open();
        frameDoc.write(
          `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:transparent;display:flex;justify-content:center;align-items:center;overflow:hidden;}</style></head><body>${rawCode}</body></html>`
        );
        frameDoc.close();
      }
      return () => {
        host.innerHTML = '';
      };
    }

    // Native Banner / AdSense tags: recreate <script> tags directly in DOM in order.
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
  }, [webAds.enabled, rawCode, slot]);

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
