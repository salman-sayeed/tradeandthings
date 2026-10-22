import type { Metadata } from "next";
import { siteConfig } from "@/config/site";

type OpenGraph = NonNullable<Metadata["openGraph"]>;

/** The site default drawn by app/opengraph-image.tsx (same size and alt). */
const DEFAULT_OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: `${siteConfig.name}: lifestyle shopping in Bangladesh` };

/**
 * Open Graph for one page (SPEC section 15). A page's openGraph replaces the parent's whole
 * object, including the file-based default image, so the shared fields and that image are
 * added here. URLs are relative: metadataBase (NEXT_PUBLIC_SITE_URL) makes them absolute.
 */
export function pageOpenGraph(og: { title: string; description?: string; url: string; images?: OpenGraph["images"] }): OpenGraph {
  return { siteName: siteConfig.name, locale: "en_BD", type: "website", images: [DEFAULT_OG_IMAGE], ...og };
}
