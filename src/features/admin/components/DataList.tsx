import Link from "next/link";
import { BulkCheckbox } from "./BulkCheckbox";
import { cardClass } from "./classes";
import { EmptyState, type EmptyStateProps } from "./EmptyState";
import { MoreMenu } from "./MoreMenu";
import { ReorderButtons } from "./ReorderButtons";
import { RowActionButton, type FormAction, type RowAction } from "./RowActionButton";
import { StatusBadge, type StatusBadgeProps } from "./StatusBadge";

export type Column<R> = {
  key: string;
  label: string;
  render: (row: R) => React.ReactNode;
  align?: "start" | "end";
  /** Hide in the table below this width (it can still show on the phone card with onCard) */
  hideBelow?: "lg" | "xl";
  /** Also show on the phone card, as "label: value" */
  onCard?: boolean;
};

type Props<R> = {
  rows: R[];
  rowKey: (row: R) => string | number;
  /** Names the table for screen readers ("Blocked phones and IPs") */
  caption: string;
  /** Header of the first column (the name) */
  titleLabel?: string;
  /** The name (links to the edit view), a muted line under it, and something small beside it (a copy button) */
  title: (row: R) => { text: string; href?: string; meta?: React.ReactNode; extra?: React.ReactNode };
  thumbnail?: (row: R) => { src?: string | null } | null;
  badges?: (row: R) => StatusBadgeProps[];
  badgesLabel?: string;
  columns?: Column<R>[];
  /** The first is a button, the rest go in the More menu */
  actions?: (row: R) => RowAction[];
  /** Up and down buttons where the order shows in the shop */
  reorder?: { move: FormAction; field?: string };
  /** Row tick boxes for a BulkBar with this form id */
  bulk?: { formId: string };
  empty: EmptyStateProps;
};

const hide = { lg: "hidden lg:table-cell", xl: "hidden xl:table-cell" };

/**
 * The admin list (ADMIN-UI.md 3.3): a table from 768 px, cards below. Both are rendered on the
 * server and one is hidden with CSS, which also hides it from screen readers.
 */
export function DataList<R>({ rows, rowKey, caption, titleLabel = "Name", title, thumbnail, badges, badgesLabel = "Status", columns = [], actions, reorder, bulk, empty }: Props<R>) {
  if (!rows.length) return <div className={cardClass}><EmptyState {...empty} /></div>;

  const actionCell = (row: R, name: string) => {
    const items = actions?.(row) ?? [];
    if (!items.length) return null;
    const [first, ...rest] = items;
    return (
      <div className="flex items-center justify-end gap-1">
        <RowActionButton item={first!} variant="button" />
        <MoreMenu label={`More actions for ${name}`} items={rest} />
      </div>
    );
  };
  const thumb = (row: R) => {
    const t = thumbnail?.(row);
    if (t === undefined || !thumbnail) return null;
    return t?.src ? (
      // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail of the 400 px file
      <img src={t.src} alt="" width={40} height={50} loading="lazy" className="aspect-[4/5] w-10 shrink-0 rounded-sm bg-bg-subtle object-cover" />
    ) : (
      <span aria-hidden className="aspect-[4/5] w-10 shrink-0 rounded-sm bg-neutral-subtle" />
    );
  };
  const name = (row: R, card: boolean) => {
    const t = title(row);
    return (
      <div className="flex min-w-0 flex-col">
        <span className="flex items-center gap-1">
          {t.href ? (
            <Link href={t.href} className={`font-medium hover:underline ${card ? "after:absolute after:inset-0" : ""}`}>{t.text}</Link>
          ) : (
            <span className="font-medium">{t.text}</span>
          )}
          {t.extra ? <span className="relative z-10">{t.extra}</span> : null}
        </span>
        {t.meta ? <span className="text-xs text-text-muted">{t.meta}</span> : null}
      </div>
    );
  };
  const badgeRow = (row: R) => {
    const list = badges?.(row) ?? [];
    return list.length ? <div className="flex flex-wrap gap-1">{list.map((b) => <StatusBadge key={b.label} {...b} />)}</div> : null;
  };
  const moveButtons = (row: R, index: number) =>
    reorder ? (
      <ReorderButtons move={reorder.move} field={reorder.field ?? "id"} id={rowKey(row)} name={title(row).text} position={index}
        isFirst={index === 0} isLast={index === rows.length - 1} />
    ) : null;

  return (
    <div className={`${cardClass} overflow-hidden`}>
      <table className="hidden w-full text-sm md:table">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-border bg-bg-subtle text-left text-xs uppercase tracking-wide text-text-muted">
          <tr>
            {bulk ? <th scope="col" className="w-12 py-1 pl-2"><BulkCheckbox formId={bulk.formId} selectAll label="Select all on this page" /></th> : null}
            {reorder ? <th scope="col" className="w-24 px-4 py-2 font-medium"><span className="sr-only">Order</span></th> : null}
            <th scope="col" className="px-4 py-2 font-medium">{titleLabel}</th>
            {badges ? <th scope="col" className="px-4 py-2 font-medium">{badgesLabel}</th> : null}
            {columns.map((c) => (
              <th key={c.key} scope="col" className={`px-4 py-2 font-medium ${c.align === "end" ? "text-right" : ""} ${c.hideBelow ? hide[c.hideBelow] : ""}`}>{c.label}</th>
            ))}
            {actions ? <th scope="col" className="px-4 py-2"><span className="sr-only">Actions</span></th> : null}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row, index) => (
            <tr key={rowKey(row)} className="transition-colors duration-[var(--duration-fast)] hover:bg-bg-subtle">
              {bulk ? <td className="py-1 pl-2"><BulkCheckbox formId={bulk.formId} value={rowKey(row)} label={`Select ${title(row).text}`} /></td> : null}
              {reorder ? <td className="px-4 py-2">{moveButtons(row, index)}</td> : null}
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">{thumb(row)}{name(row, false)}</div>
              </td>
              {badges ? <td className="px-4 py-3">{badgeRow(row)}</td> : null}
              {columns.map((c) => (
                <td key={c.key} className={`px-4 py-3 ${c.align === "end" ? "text-right tabular-nums" : ""} ${c.hideBelow ? hide[c.hideBelow] : ""}`}>{c.render(row)}</td>
              ))}
              {actions ? <td className="px-4 py-2">{actionCell(row, title(row).text)}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="divide-y divide-border md:hidden">
        {rows.map((row, index) => (
          <li key={rowKey(row)} className="relative flex gap-3 p-4">
            {bulk ? <div className="-ml-2 -mt-2"><BulkCheckbox formId={bulk.formId} value={rowKey(row)} label={`Select ${title(row).text}`} /></div> : null}
            {thumb(row)}
            <div className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm">
              {name(row, true)}
              {badgeRow(row)}
              {columns.filter((c) => c.onCard).map((c) => (
                <p key={c.key} className="text-text-muted"><span className="text-xs">{c.label}: </span><span className="text-text">{c.render(row)}</span></p>
              ))}
            </div>
            <div className="relative z-10 flex flex-col items-end gap-1">
              {actionCell(row, title(row).text)}
              {moveButtons(row, index)}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
