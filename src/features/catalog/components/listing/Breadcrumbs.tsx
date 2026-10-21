import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { publicEnv } from "@/lib/env";
import type { Crumb } from "../../types";

/** Home > Men > Polo Tshirt. The current page is not a link. Adds BreadcrumbList JSON-LD. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      ...(item.href ? { item: new URL(item.href, publicEnv.NEXT_PUBLIC_SITE_URL).toString() } : {}),
    })),
  };
  return (
    <nav aria-label="Breadcrumb" className="py-3 text-sm text-text-muted">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((item, i) => (
          <li key={`${item.name}-${i}`} className="flex min-w-0 items-center gap-1">
            {i > 0 ? <ChevronRight aria-hidden size={14} className="shrink-0" /> : null}
            {item.href ? (
              <Link href={item.href} className="hover:text-text hover:underline">{item.name}</Link>
            ) : (
              <span aria-current="page" className="truncate text-text">{item.name}</span>
            )}
          </li>
        ))}
      </ol>
      <script
        type="application/ld+json"
        // Escape "<" so the JSON can never close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </nav>
  );
}
