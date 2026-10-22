"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect } from "react";
import { initAnalytics, pageView } from "../track";

type AnalyticsScriptsProps = { pixelId?: string; gaId?: string };

/**
 * Meta Pixel and GA4 for the shop (SPEC sections 3 and 15). Mounted in app/(shop)/layout.tsx
 * only. Without ids it renders nothing and every track call stays a no-op.
 */
export function AnalyticsScripts({ pixelId, gaId }: AnalyticsScriptsProps) {
  const pathname = usePathname();
  // During render, so the stubs exist before any page effect fires its first event
  initAnalytics({ pixelId, gaId });

  useEffect(() => {
    if (pixelId) pageView(pathname);
  }, [pixelId, pathname]);

  return (
    <>
      {pixelId ? <Script id="meta-pixel" src="https://connect.facebook.net/en_US/fbevents.js" strategy="afterInteractive" /> : null}
      {gaId ? <Script id="ga4" src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" /> : null}
    </>
  );
}
