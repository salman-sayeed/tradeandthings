import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { todayInDhaka } from "@/lib/format-date";
import { dhakaDayRange } from "../../orders/server/queries";
import { countLowStock } from "../../stock/server/queries";
import { salesByDay, type DaySales } from "../sales";

// Dashboard counts (docs/ADMIN.md 4.1). Each is one indexed count. Callers ran requireStaff().

export type DashboardCounts = { newToday: number; unconfirmed: number; awaitingPayment: number; lowStock: number };

export async function getDashboardCounts(): Promise<DashboardCounts> {
  const supabase = await createSessionClient();
  const [from, to] = dhakaDayRange(todayInDhaka());
  const count = (q: PromiseLike<{ count: number | null; error: { message: string } | null }>) =>
    Promise.resolve(q).then((r) => {
      if (r.error) throw new Error(`getDashboardCounts: ${r.error.message}`);
      return r.count ?? 0;
    });
  const orders = () => supabase.from("orders").select("id", { count: "exact", head: true });
  const [newToday, unconfirmed, awaitingPayment, lowStock] = await Promise.all([
    count(orders().gte("placed_at", from).lt("placed_at", to)),
    count(orders().eq("status", "pending_confirmation")),
    count(orders().eq("payment_status", "awaiting_verification")),
    countLowStock(),
  ]);
  return { newToday, unconfirmed, awaitingPayment, lowStock };
}

/** The last 7 Dhaka days of sales (orders placed, cancelled left out). A few hundred rows at most. */
export async function getWeekSales(): Promise<DaySales[]> {
  const supabase = await createSessionClient();
  const today = todayInDhaka();
  const [from] = dhakaDayRange(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date(Date.parse(`${today}T12:00:00+06:00`) - 6 * 86_400_000)));
  const { data, error } = await supabase.from("orders").select("placed_at, total").gte("placed_at", from).neq("status", "cancelled").limit(5000);
  if (error) throw new Error(`getWeekSales: ${error.message}`);
  return salesByDay(data.map((o) => ({ placedAt: o.placed_at, total: o.total })), today);
}
