"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { PRODUCT } from "@/lib/product";

const META_PIXEL_ID = "1453533536945358";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

export function MetaPixel() {
  const pathname = usePathname();
  const previousPathname = useRef(pathname);
  const trackedPurchases = useRef(new Set<string>());

  const trackPurchase = useCallback(() => {
    if (window.location.pathname !== "/thank-you" || !window.fbq) return;

    const params = new URLSearchParams(window.location.search);
    const orderId = params.get("orderId")?.trim();
    const value = Number(params.get("total"));
    const quantity = Math.max(1, Number(params.get("quantity")) || 1);

    if (!orderId || !Number.isFinite(value) || value <= 0) return;

    const storageKey = `meta-purchase:${orderId}`;
    let trackedInSession = false;

    try {
      trackedInSession = window.sessionStorage.getItem(storageKey) === "1";
    } catch {
      // Continue with in-memory deduplication when storage is unavailable.
    }

    if (trackedInSession || trackedPurchases.current.has(orderId)) return;

    window.fbq("track", "Purchase", {
      value: Number(value.toFixed(2)),
      currency: PRODUCT.currency,
      content_ids: [PRODUCT.id],
      content_type: "product",
      contents: [{ id: PRODUCT.id, quantity }],
      num_items: quantity,
    });

    trackedPurchases.current.add(orderId);
    try {
      window.sessionStorage.setItem(storageKey, "1");
    } catch {
      // The in-memory set still prevents duplicate events during this visit.
    }
  }, []);

  useEffect(() => {
    if (previousPathname.current !== pathname) {
      previousPathname.current = pathname;
      window.fbq?.("track", "PageView");
    }

    trackPurchase();
  }, [pathname, trackPurchase]);

  return (
    <>
      <Script id="meta-pixel" strategy="afterInteractive" onReady={trackPurchase}>
        {`
          !function(f,b,e,v,n,t,s)
          {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
          n.callMethod.apply(n,arguments):n.queue.push(arguments)};
          if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
          n.queue=[];t=b.createElement(e);t.async=!0;
          t.src=v;s=b.getElementsByTagName(e)[0];
          s.parentNode.insertBefore(t,s)}(window, document,'script',
          'https://connect.facebook.net/en_US/fbevents.js');
          fbq('init', '${META_PIXEL_ID}');
          fbq('track', 'PageView');
        `}
      </Script>
      <noscript>
        <img
          height="1"
          width="1"
          style={{ display: "none" }}
          src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
          alt=""
        />
      </noscript>
    </>
  );
}
