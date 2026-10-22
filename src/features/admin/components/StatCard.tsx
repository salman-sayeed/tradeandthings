import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { cardClass } from "./classes";

type Props = { label: string; value: React.ReactNode; href?: string; icon: LucideIcon; note?: React.ReactNode; tone?: "neutral" | "warning" };

/** One number on the dashboard (ADMIN-UI.md 3.7); a link to the list behind it when there is one. */
export function StatCard({ label, value, href, icon: Icon, note, tone = "neutral" }: Props) {
  const body = (
    <>
      <span className="flex items-center justify-between gap-2 text-sm text-text-muted">
        {label}
        <Icon aria-hidden size={18} strokeWidth={1.75} className={tone === "warning" ? "text-warning" : undefined} />
      </span>
      <span className="text-2xl font-semibold tabular-nums">{value}</span>
      {note ? <span className="text-xs text-text-muted">{note}</span> : null}
    </>
  );
  const className = `${cardClass} flex h-full flex-col gap-1 p-4`;
  return href ? <Link href={href} className={`${className} transition-colors duration-[var(--duration-fast)] hover:bg-bg-subtle`}>{body}</Link> : <div className={className}>{body}</div>;
}
