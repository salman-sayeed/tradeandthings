import type { NextConfig } from "next";
import { ADMIN_REDIRECT_SOURCE, appMode } from "./src/lib/app-mode";
import { buildCsp } from "./src/lib/csp";

// Security headers for every response (SPEC section 6, ADMIN.md section 2). The CSP allows only
// what Meta Pixel, GA4 and Turnstile need (src/lib/csp.ts); one policy for shop and admin.
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  {
    key: "Content-Security-Policy",
    value: buildCsp({
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
      dev: process.env.NODE_ENV === "development",
    }),
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    // Never use Vercel image optimization: it bills by usage (SPEC sections 2 and 12).
    // Images are resized to WebP in the browser at upload and served as-is.
    unoptimized: true,
  },
  // Admin project (APP_MODE=admin, read at build time): shop pages are never served there.
  async redirects() {
    if (appMode() !== "admin") return [];
    return [
      { source: "/", destination: "/admin", permanent: false },
      { source: ADMIN_REDIRECT_SOURCE, destination: "/admin", permanent: false },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Filtered listings: only the base URL is indexed (CATEGORY-LISTING.md section 9). These
      // keys only; f_<group> filters get the same noindex from the page in the browser.
      ...["stock", "min", "max", "sub", "size", "sort", "q", "page"].map((key) => ({
        source: "/:category/:sub?",
        has: [{ type: "query" as const, key }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
      })),
      // Staff area: never indexed, never cached by a CDN (docs/ADMIN.md sections 1 and 2).
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
    ];
  },
};

export default nextConfig;
