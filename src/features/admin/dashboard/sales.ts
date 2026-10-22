// Sales by Dhaka day for the dashboard (ADMIN-UI.md 4, decided Oct 22): every order placed that
// day except cancelled ones, unpaid and undelivered included. Pure, so the tests run in Node.

export type DaySales = { day: string; total: number; orders: number };

const dhakaDay = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date(iso));

/** The last `days` Dhaka days ending with `today` (yyyy-mm-dd), oldest first, with zero days kept. */
export function salesByDay(orders: { placedAt: string; total: number }[], today: string, days = 7): DaySales[] {
  const end = new Date(`${today}T12:00:00+06:00`).getTime();
  const list = Array.from({ length: days }, (_, i) => ({ day: dhakaDay(new Date(end - (days - 1 - i) * 86_400_000).toISOString()), total: 0, orders: 0 }));
  const byDay = new Map(list.map((d) => [d.day, d]));
  for (const o of orders) {
    const d = byDay.get(dhakaDay(o.placedAt));
    if (d) {
      d.total += o.total;
      d.orders += 1;
    }
  }
  return list;
}

/** "+18%" against yesterday; null when yesterday had no sales. */
export function changeAgainst(today: number, yesterday: number): number | null {
  return yesterday > 0 ? Math.round(((today - yesterday) / yesterday) * 100) : null;
}
