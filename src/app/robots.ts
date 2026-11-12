import type { MetadataRoute } from "next";
import { publicEnv } from "@/lib/env";

// /robots.txt (SPEC section 15). Admin, checkout and order pages are never indexed.
export default function robots(): MetadataRoute.Robots {
  const base = publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/checkout", "/order", "/account"] },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
