import { Banknote, Boxes, Clock, ShoppingBag, Wallet } from "lucide-react";
import { AlertSwitch } from "@/features/admin/alerts/components/AlertSwitch";
import { NewOrdersBar } from "@/features/admin/alerts/components/NewOrdersBar";
import { isPushSubscriptionSaved, removePushSubscription, savePushSubscription, sendTestPush } from "@/features/admin/alerts/server/actions";
import { DataList } from "@/features/admin/components/DataList";
import { FormSection } from "@/features/admin/components/FormSection";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { StatCard } from "@/features/admin/components/StatCard";
import { TimeAgo } from "@/features/admin/components/TimeAgo";
import { WeekChart } from "@/features/admin/dashboard/components/WeekChart";
import { changeAgainst } from "@/features/admin/dashboard/sales";
import { getDashboardCounts, getWeekSales } from "@/features/admin/dashboard/server/queries";
import { orderListQuerySchema } from "@/features/admin/orders/schemas";
import { listOrders, type OrderRow } from "@/features/admin/orders/server/queries";
import { requireStaff } from "@/features/admin/server/session";
import { publicEnv } from "@/lib/env";
import { formatPrice } from "@/lib/format-price";

export const metadata = { title: "Dashboard" };

// Landing page after login (docs/ADMIN.md 4.1, ADMIN-UI.md 4): today's sales, the counts that
// open filtered lists, the last 7 days, the oldest orders waiting, and the order alert switch.
export default async function AdminDashboardPage() {
  const staff = await requireStaff();
  const [counts, week, oldest] = await Promise.all([
    getDashboardCounts(),
    getWeekSales(),
    listOrders(orderListQuerySchema.parse({})), // the default view: pending, oldest first
  ]);
  const today = week.at(-1)!;
  const yesterday = week.at(-2)!;
  const change = changeAgainst(today.total, yesterday.total);

  return (
    <>
      <PageHeader title="Dashboard" help={`Hello ${staff.fullName.split(" ")[0]}. Today, Dhaka time.`} />
      <NewOrdersBar shown={counts.unconfirmed} />
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <li className="col-span-2 md:col-span-1">
          <StatCard label="Sales today" icon={Banknote} value={formatPrice(today.total)}
            note={<>{today.orders} order{today.orders === 1 ? "" : "s"} · {change === null ? `yesterday ${formatPrice(yesterday.total)}` : `${change >= 0 ? "+" : ""}${change}% vs yesterday`}</>} />
        </li>
        <li><StatCard label="New today" icon={ShoppingBag} value={counts.newToday} href="/admin/orders?status=all&date=today" /></li>
        <li><StatCard label="Unconfirmed" icon={Clock} value={counts.unconfirmed} href="/admin/orders" tone={counts.unconfirmed ? "warning" : "neutral"} /></li>
        <li><StatCard label="Payment to check" icon={Wallet} value={counts.awaitingPayment} href="/admin/orders?status=all&payment=awaiting_verification" tone={counts.awaitingPayment ? "warning" : "neutral"} /></li>
        <li><StatCard label="Sizes low on stock" icon={Boxes} value={counts.lowStock} href="/admin/stock?tab=low" /></li>
      </ul>
      <WeekChart days={week} />
      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-base font-semibold">Oldest unconfirmed</h2>
          {oldest.total > 5 ? <a href="/admin/orders" className="text-sm text-accent-text underline">All {oldest.total} unconfirmed</a> : null}
        </div>
        <DataList<OrderRow>
          rows={oldest.rows.slice(0, 5)}
          rowKey={(o) => o.id}
          caption="Oldest unconfirmed orders"
          titleLabel="Order"
          title={(o) => ({ text: o.orderNumber, href: `/admin/orders/${o.orderNumber}`, meta: <TimeAgo iso={o.placedAt} /> })}
          columns={[
            { key: "customer", label: "Customer", render: (o) => o.customerName, onCard: true },
            { key: "total", label: "Total", render: (o) => formatPrice(o.total), align: "end", onCard: true },
          ]}
          empty={{ icon: ShoppingBag, title: "Nothing waiting", text: "Every order is confirmed." }}
        />
      </section>
      <FormSection id="alerts" title="Order alerts on this device" help="A sound in the open panel and a notification on this phone or computer when an order is placed.">
        <AlertSwitch
          vapidPublicKey={publicEnv.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null}
          save={savePushSubscription}
          remove={removePushSubscription}
          isSaved={isPushSubscriptionSaved}
          test={sendTestPush}
        />
      </FormSection>
    </>
  );
}
