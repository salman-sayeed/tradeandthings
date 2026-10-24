import { ShoppingBag } from "lucide-react";
import { NewOrdersBar } from "@/features/admin/alerts/components/NewOrdersBar";
import { BulkBar, type BulkAction } from "@/features/admin/components/BulkBar";
import { inputClass, labelClass } from "@/features/admin/components/classes";
import { CopyButton } from "@/features/admin/components/CopyButton";
import { DataList } from "@/features/admin/components/DataList";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { Pager } from "@/features/admin/components/Pager";
import { Tabs } from "@/features/admin/components/Tabs";
import { TimeAgo } from "@/features/admin/components/TimeAgo";
import { Toolbar } from "@/features/admin/components/Toolbar";
import { NoAddressBadge } from "@/features/admin/orders/components/NoAddressBadge";
import { orderListQuerySchema } from "@/features/admin/orders/schemas";
import { bulkOrderStatus } from "@/features/admin/orders/server/actions";
import { countOrdersByStatus, getOrderOptions, listOrders, PAGE_SIZE, type OrderRow } from "@/features/admin/orders/server/queries";
import { ORDER_STATUSES, PAYMENT_LABELS, paymentLabel, paymentTone, STATUS_LABELS, statusLabel, statusTone } from "@/features/admin/orders/status";
import { requireStaff } from "@/features/admin/server/session";
import { formatPrice } from "@/lib/format-price";

export const metadata = { title: "Orders" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const BULK_FORM = "orders-bulk";
const SHORT: Record<string, string> = { pending_confirmation: "Pending" };

// Orders (docs/ADMIN.md 4.3, ADMIN-UI.md 4): status tabs with counts (Pending confirmation first,
// oldest first), filters in the URL, bulk Confirm / Mark packed / Cancel, the new-orders bar.
export default async function AdminOrdersPage({ searchParams }: Props) {
  await requireStaff();
  const query = orderListQuerySchema.parse(await searchParams);
  const [{ rows, total }, options, counts] = await Promise.all([listOrders(query), getOrderOptions(), countOrdersByStatus()]);
  const filters = { q: query.q, payment: query.payment ?? "", method: query.method ?? "", channel: query.channel ?? "", date: query.date ?? "" };
  const keep: Record<string, string> = query.status === "pending_confirmation" ? {} : { status: query.status };
  const href = (extra: Record<string, string>) =>
    `?${new URLSearchParams(Object.entries({ ...keep, ...filters, ...extra }).filter(([, v]) => v))}`;
  const label = (list: { code: string; label: string }[], code: string) => list.find((o) => o.code === code)?.label ?? code;

  const bulk: BulkAction[] =
    query.status === "pending_confirmation" ? [{ value: "confirmed", label: "Confirm" }]
    : query.status === "confirmed" ? [{ value: "packed", label: "Mark packed" }]
    : [];
  if (["pending_confirmation", "confirmed", "packed"].includes(query.status)) {
    bulk.push({
      value: "cancelled", label: "Cancel", danger: true,
      confirm: { title: "Cancel the selected orders?", body: "Their stock goes back and coupon uses are released. The reason is shown to each customer.", confirmLabel: "Cancel orders", tone: "danger" },
      extra: (
        <label className={labelClass}>
          Reason (shown to the customers)
          <input data-bulk-extra name="reason" required maxLength={300} className={inputClass} />
        </label>
      ),
    });
  }

  return (
    <>
      <PageHeader title="Orders" help={query.status === "pending_confirmation" ? "Waiting for confirmation, oldest first." : undefined} />
      <Tabs label="Order status" active={query.status}
        hrefFor={(k) => `?${new URLSearchParams(Object.entries({ ...filters, status: k === "pending_confirmation" ? "" : k }).filter(([, v]) => v))}`}
        tabs={[...ORDER_STATUSES.map((s) => ({ key: s, label: SHORT[s] ?? STATUS_LABELS[s], count: counts[s] })), { key: "all", label: "All", count: counts.all }]} />
      <Toolbar
        search={{ name: "q", placeholder: "Order number or phone", value: query.q }}
        keep={keep}
        filters={[
          { name: "payment", label: "Payment", value: filters.payment, options: [{ value: "", label: "Any payment" }, ...Object.entries(PAYMENT_LABELS).map(([value, l]) => ({ value, label: l }))] },
          { name: "method", label: "Method", value: filters.method, options: [{ value: "", label: "Any method" }, ...options.methods.map((m) => ({ value: m.code, label: m.label }))] },
          { name: "channel", label: "Channel", value: filters.channel, options: [{ value: "", label: "Any channel" }, ...options.channels.map((c) => ({ value: c.code, label: c.label }))] },
          { name: "date", label: "Placed on", kind: "date", value: filters.date, options: [{ value: "today", label: "Today" }] },
        ]}
        total={total}
        noun={["order", "orders"]}
      />
      <NewOrdersBar shown={counts.pending_confirmation} />
      <DataList<OrderRow>
        rows={rows}
        rowKey={(o) => o.id}
        caption="Orders"
        titleLabel="Order"
        title={(o) => ({ text: o.orderNumber, href: `/admin/orders/${o.orderNumber}`, meta: <TimeAgo iso={o.placedAt} />,
          extra: <CopyButton compact value={o.orderNumber} label={`Copy ${o.orderNumber}`} /> })}
        badges={(o) => [
          { tone: statusTone(o.status), label: statusLabel(o.status) },
          { tone: paymentTone(o.paymentStatus), label: `${label(options.methods, o.paymentMethod)}: ${paymentLabel(o.paymentStatus)}` },
        ]}
        columns={[
          { key: "customer", label: "Customer", render: (o) => (
            <span className="flex flex-col items-start gap-0.5">
              <span>{o.customerName}</span>
              <span className="text-xs text-text-muted">{o.phone}</span>
              {o.hasAddress ? null : <NoAddressBadge />}
            </span>
          ), onCard: true },
          { key: "total", label: "Total", render: (o) => formatPrice(o.total), align: "end", onCard: true },
          { key: "channel", label: "Channel", render: (o) => label(options.channels, o.channel), hideBelow: "lg" },
        ]}
        bulk={bulk.length ? { formId: BULK_FORM } : undefined}
        empty={query.q || query.payment || query.method || query.channel || query.date
          ? { icon: ShoppingBag, title: "No orders match", text: "Try another search or clear the filters.", action: { href: href({ q: "", payment: "", method: "", channel: "", date: "" }), label: "Clear filters" } }
          : { icon: ShoppingBag, title: query.status === "pending_confirmation" ? "Nothing waiting" : "No orders here", text: query.status === "pending_confirmation" ? "New website orders appear here first." : undefined }}
      />
      <Pager page={query.page} total={total} pageSize={PAGE_SIZE} href={(p) => href({ page: String(p) })} />
      {bulk.length ? <BulkBar formId={BULK_FORM} action={bulkOrderStatus} noun={["order", "orders"]} actions={bulk} /> : null}
    </>
  );
}
