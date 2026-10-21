import { buildProductJsonLd, type ProductJsonLdInput } from "../../lib/buildProductJsonLd";

/** Product structured data; the breadcrumb's JSON-LD comes with the Breadcrumbs component */
export function ProductJsonLd(props: ProductJsonLdInput) {
  return (
    <script
      type="application/ld+json"
      // Escape "<" so the JSON can never close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(buildProductJsonLd(props)).replace(/</g, "\\u003c") }}
    />
  );
}
