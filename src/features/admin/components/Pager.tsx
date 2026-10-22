import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { iconButtonClass } from "./classes";

type Props = { page: number; total: number; pageSize: number; href: (page: number) => string };

/** "1–25 of 312" with previous and next, for server-paginated admin lists (25 per page). */
export function Pager({ page, total, pageSize, href }: Props) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const arrow = (target: number, enabled: boolean, label: string, Icon: typeof ChevronLeft) =>
    enabled ? (
      <Link href={href(target)} aria-label={label} className={`${iconButtonClass} border border-border bg-bg`}><Icon aria-hidden size={18} /></Link>
    ) : (
      <span aria-hidden className={`${iconButtonClass} border border-border opacity-40`}><Icon size={18} /></span>
    );
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-4 text-sm">
      <span className="text-text-muted tabular-nums">{from}–{to} of {total}</span>
      <span className="flex items-center gap-2">
        <span className="hidden text-text-muted sm:inline">Page {page} of {pages}</span>
        {arrow(page - 1, page > 1, "Previous page", ChevronLeft)}
        {arrow(page + 1, page < pages, "Next page", ChevronRight)}
      </span>
    </nav>
  );
}
