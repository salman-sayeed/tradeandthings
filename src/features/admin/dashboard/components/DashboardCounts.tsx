import Link from "next/link";
import type { DashboardCounts as Counts } from "../server/queries";

type Props = { counts: Counts };

/** Four counts, each opening the filtered list behind it (ADMIN.md 4.1). */
export function DashboardCounts({ counts }: Props) {
  const tiles = [
    { label: "New orders today", value: counts.newToday, href: "/admin/orders?status=all&date=today" },
    { label: "Unconfirmed orders", value: counts.unconfirmed, href: "/admin/orders" },
    { label: "Awaiting payment check", value: counts.awaitingPayment, href: "/admin/orders?status=all&payment=awaiting_verification" },
    { label: "Sizes low on stock", value: counts.lowStock, href: "/admin/stock?view=low" },
  ];
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {tiles.map((t) => (
        <li key={t.label}>
          <Link href={t.href} className="flex flex-col gap-1 rounded-sm border border-border p-3 hover:bg-bg-subtle">
            <span className="text-3xl font-semibold">{t.value}</span>
            <span className="text-sm text-text-muted">{t.label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
