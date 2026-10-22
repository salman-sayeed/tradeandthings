import { formatPrice } from "@/lib/format-price";
import { cardClass } from "../../components/classes";
import type { DaySales } from "../sales";

const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "Asia/Dhaka" });

/** Last 7 days as plain CSS bars (no chart library); each bar's amount is in its label. */
export function WeekChart({ days }: { days: DaySales[] }) {
  const max = Math.max(1, ...days.map((d) => d.total));
  const total = days.reduce((n, d) => n + d.total, 0);
  return (
    <section aria-labelledby="week-title" className={`${cardClass} flex flex-col gap-4 p-4 md:p-5`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="week-title" className="text-base font-semibold">Last 7 days</h2>
        <span className="text-sm text-text-muted">{formatPrice(total)} · {days.reduce((n, d) => n + d.orders, 0)} orders</span>
      </div>
      <ul className="flex h-40 items-end gap-2">
        {days.map((d, i) => (
          <li key={d.day} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="sr-only">{d.day}: {formatPrice(d.total)}, {d.orders} orders</span>
            <span aria-hidden title={`${formatPrice(d.total)} · ${d.orders} orders`}
              className={`w-full max-w-12 rounded-t-sm ${i === days.length - 1 ? "bg-accent" : "bg-neutral-subtle"}`}
              style={{ height: `${Math.max(2, (d.total / max) * 100)}%` }} />
            <span aria-hidden className="text-xs text-text-muted">{weekday.format(new Date(`${d.day}T12:00:00+06:00`))}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
