import { FolderTree, Pencil } from "lucide-react";
import Link from "next/link";
import { cardClass, smallButtonClass } from "../../components/classes";
import { EmptyState } from "../../components/EmptyState";
import { ReorderButtons } from "../../components/ReorderButtons";
import type { FormAction } from "../../components/RowActionButton";
import { StatusBadge } from "../../components/StatusBadge";
import type { CategoryRow } from "../server/queries";

type Props = { categories: CategoryRow[]; counts: Map<number, number>; move: FormAction };

/**
 * Top-level categories with their subcategories indented under them, in navbar order
 * (ADMIN-UI.md 4). Up and down move a category among its siblings.
 */
export function CategoryTree({ categories, counts, move }: Props) {
  const top = categories.filter((c) => c.parentId === null);
  if (!top.length) {
    return <div className={cardClass}><EmptyState icon={FolderTree} title="No categories yet" text="Add the top-level categories first (Men, Women…), then their subcategories." /></div>;
  }
  const childrenOf = (id: number) => categories.filter((c) => c.parentId === id);
  const total = (c: CategoryRow) => (counts.get(c.id) ?? 0) + childrenOf(c.id).reduce((n, child) => n + (counts.get(child.id) ?? 0), 0);

  const row = (c: CategoryRow, index: number, siblings: CategoryRow[], child: boolean) => (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 py-2 pr-2 ${child ? "pl-10 md:pl-14" : "pl-4"}`}>
      <ReorderButtons move={move} field="id" id={c.id} name={c.name} position={index} isFirst={index === 0} isLast={index === siblings.length - 1} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Link href={`/admin/categories/${c.id}`} className={`hover:underline ${child ? "font-medium" : "font-semibold"}`}>{c.name}</Link>
        <span className="text-xs text-text-muted">
          <span className="font-mono">{c.code}</span> · /{c.slug}{c.groupLabel ? ` · ${c.groupLabel}` : ""}
        </span>
      </div>
      <span className="text-sm tabular-nums text-text-muted">{total(c)} product{total(c) === 1 ? "" : "s"}</span>
      {c.active ? <StatusBadge tone="success" label="Shown" /> : <StatusBadge label="Hidden" />}
      <Link href={`/admin/categories/${c.id}`} className={smallButtonClass}><Pencil aria-hidden size={14} /> Edit</Link>
    </div>
  );

  return (
    <ul className={`${cardClass} divide-y divide-border`}>
      {top.map((parent, i) => (
        <li key={parent.id}>
          {row(parent, i, top, false)}
          {childrenOf(parent.id).length ? (
            <ul className="divide-y divide-border border-t border-border bg-bg-subtle/40">
              {childrenOf(parent.id).map((child, j, all) => <li key={child.id}>{row(child, j, all, true)}</li>)}
            </ul>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
