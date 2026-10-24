import Link from "next/link";
import type { NavCategory } from "../../types";
import { CategoryDropdown } from "./CategoryDropdown";

/** Desktop row 2: Home, then top-level categories in order. With subcategories: dropdown. */
export function CategoryBar({ categories }: { categories: NavCategory[] }) {
  return (
    <div className="container-page relative">
      <ul className="flex h-10 items-center gap-2">
        <li>
          <Link href="/" className="flex min-h-10 items-center px-3 text-base font-medium">
            Home
          </Link>
        </li>
        {categories.map((category) =>
          category.children.length > 0 ? (
            <CategoryDropdown key={category.slug} category={category} />
          ) : (
            <li key={category.slug}>
              <Link href={category.href} className="flex min-h-10 items-center px-3 text-base font-medium">
                {category.name}
              </Link>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
