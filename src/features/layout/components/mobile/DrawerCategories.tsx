import { ChevronDown } from "lucide-react";
import Link from "next/link";
import type { NavCategory } from "../../types";

const row = "flex min-h-11 items-center px-4 text-lg";

/** Home, then each top-level category. Ones with subcategories are a native accordion. */
export function DrawerCategories({ categories }: { categories: NavCategory[] }) {
  return (
    <nav aria-label="Categories">
      <ul>
        <li><Link href="/" className={row}>Home</Link></li>
        {categories.map((category) => (
          <li key={category.slug}>
            {category.children.length === 0 ? (
              <Link href={category.href} className={row}>{category.name}</Link>
            ) : (
              <details className="group">
                <summary className={`${row} cursor-pointer list-none justify-between`}>
                  {category.name}
                  <ChevronDown aria-hidden size={18} className="group-open:rotate-180" />
                </summary>
                <ul className="pb-2 pl-4">
                  <li><Link href={category.href} className={`${row} text-base`}>All {category.name}</Link></li>
                  {groupLinks(category).map((link) =>
                    "heading" in link ? (
                      <li key={`h-${link.heading}`} className="px-4 pt-2 text-sm font-semibold text-text-muted">
                        {link.heading}
                      </li>
                    ) : (
                      <li key={link.href + link.name}>
                        <Link href={link.href} className={`${row} text-base`}>{link.name}</Link>
                      </li>
                    ),
                  )}
                </ul>
              </details>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Flat list with a heading before each group (Footwear: Men, Women), then the extra links. */
function groupLinks(category: NavCategory) {
  const out: ({ heading: string } | { name: string; href: string })[] = [];
  let current: string | null = null;
  for (const child of category.children) {
    if (child.groupLabel && child.groupLabel !== current) out.push({ heading: child.groupLabel });
    current = child.groupLabel;
    out.push(child);
  }
  return [...out, ...category.extraLinks];
}
