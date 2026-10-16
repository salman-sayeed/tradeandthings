import { siteConfig } from "@/config/site";
import { publicEnv } from "@/lib/env";

/** Organization and WebSite structured data for the home page (LANDING.md section 1). */
export function HomeJsonLd() {
  const url = publicEnv.NEXT_PUBLIC_SITE_URL;
  const sameAs = Object.values(siteConfig.social).filter(Boolean);
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: siteConfig.name,
      url,
      email: siteConfig.contact.email,
      telephone: siteConfig.contact.phone,
      ...(sameAs.length ? { sameAs } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: siteConfig.name,
      url,
      potentialAction: {
        "@type": "SearchAction",
        target: `${url}/search?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ];
  return (
    <script
      type="application/ld+json"
      // Escape "<" so the JSON can never close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
