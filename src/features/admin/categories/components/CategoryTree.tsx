import Link from "next/link";
import type { CategoryRow } from "../server/queries";

type Props = { categories: CategoryRow[] };

/** Top-level categories, each with its subcategories, in navbar order. */
export function CategoryTree({ categories }: Props) {
  const top = categories.filter((c) => c.parentId === null);
  if (!top.length) return <p className="text-sm text-text-muted">No categories yet.</p>;
  return (
    <ul className="flex flex-col divide-y divide-border border-y border-border">
      {top.map((parent) => (
        <li key={parent.id} className="flex flex-col gap-1 py-3">
          {renderRow(parent)}
          <ul className="flex flex-col gap-1 pl-4">
            {categories.filter((c) => c.parentId === parent.id).map((child) => (
              <li key={child.id}>{renderRow(child)}</li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

function renderRow(category: CategoryRow) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm">
      <Link href={`/admin/categories/${category.id}`} className={`text-accent-text underline ${category.parentId ? "" : "font-semibold"}`}>
        {category.name}
      </Link>
      <span className="font-mono text-text-muted">{category.code}</span>
      <span className="text-text-muted">/{category.slug}</span>
      {category.groupLabel ? <span className="text-text-muted">Group: {category.groupLabel}</span> : null}
      <span className="text-text-muted">Order {category.sortOrder}</span>
      {category.active ? null : <span className="text-warning">Hidden</span>}
    </div>
  );
}
