/**
 * The content pages (docs/layouts/CONTENT.md): one shop route each, text in `content_pages`.
 * Shared by the shop routes, the sitemap and /admin/content. The database allows only these slugs.
 */
export const CONTENT_PAGES = [
  { slug: "about", label: "About Us" },
  { slug: "terms", label: "Terms and Conditions" },
  { slug: "privacy", label: "Privacy Policy" },
  { slug: "return-refund", label: "Return & Refund" },
  { slug: "payment-shipping", label: "Payment & Shipping" },
  { slug: "faq", label: "FAQ" },
] as const;

export type ContentSlug = (typeof CONTENT_PAGES)[number]["slug"];
export const CONTENT_SLUGS = CONTENT_PAGES.map((p) => p.slug) as [ContentSlug, ...ContentSlug[]];
