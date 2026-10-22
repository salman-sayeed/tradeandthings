import type { MetadataRoute } from "next";
import { catalogSitemapEntries } from "@/features/catalog/server/sitemapEntries";
import { getPublishedContentPages } from "@/features/content/server/getContentPage";
import { publicEnv } from "@/lib/env";

// /sitemap.xml (SPEC section 15): home, contact, active categories and products, published
// content pages. ISR like the pages it lists; never reads cookies or headers.
export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const [catalog, content] = await Promise.all([catalogSitemapEntries(), getPublishedContentPages()]);
  return [
    { url: `${base}/` },
    { url: `${base}/contact` },
    ...catalog.map((e) => ({ url: `${base}${e.path}`, ...(e.lastModified ? { lastModified: e.lastModified } : {}) })),
    ...content.map((p) => ({ url: `${base}/${p.slug}`, lastModified: p.updatedAt })),
  ];
}
