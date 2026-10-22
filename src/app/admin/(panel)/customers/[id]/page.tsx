import { Banknote, PackageCheck, ShoppingBag, Undo2 } from "lucide-react";
import { CopyButton } from "@/features/admin/components/CopyButton";
import { DataList } from "@/features/admin/components/DataList";
import { FormSection } from "@/features/admin/components/FormSection";
import { StatCard } from "@/features/admin/components/StatCard";
import { StatusBadge } from "@/features/admin/components/StatusBadge";
import { TimeAgo } from "@/features/admin/components/TimeAgo";
import { notFound } from "next/navigation";
import { BlockForm } from "@/features/admin/blocklist/components/BlockForm";
import { UnblockButton } from "@/features/admin/blocklist/components/UnblockButton";
import { blockContact, unblockContact } from "@/features/admin/blocklist/server/actions";
import { findBlock } from "@/features/admin/blocklist/server/queries";
import { NoteForm } from "@/features/admin/components/NoteForm";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { saveCustomerNote } from "@/features/admin/customers/server/actions";
import { getCustomer } from "@/features/admin/customers/server/queries";
import { CourierLinks } from "@/features/admin/orders/components/CourierLinks";
import { RISK_RATE, statusTone, badRate, statusLabel } from "@/features/admin/orders/status";
import { requireStaff } from "@/features/admin/server/session";
import { formatPrice } from "@/lib/format-price";

export const metadata = { title: "Customer" };

type Props = { params: Promise<{ id: string }> };

export default async function AdminCustomerPage({ params }: Props) {
  await requireStaff();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const customer = await getCustomer(id);
  if (!customer) notFound();
  const block = await findBlock("phone", customer.phone);
  const rate = badRate(customer.orders, customer.cancelled, customer.returned);

  const orderRows = customer.recentOrders;
  return (
    <>
      <PageHeader title={customer.name || customer.phone} breadcrumbs={[{ href: "/admin/customers", label: "Customers" }]}
        badges={<>
          {block ? <StatusBadge tone="danger" label="Blocked" /> : null}
          {rate !== null && rate >= RISK_RATE ? <StatusBadge tone="danger" label="High risk" /> : null}
        </>}
        help={<span className="inline-flex items-center gap-1">{customer.phone}<CopyButton compact value={customer.phone} label={`Copy ${customer.phone}`} />{customer.email ? ` · ${customer.email}` : ""}</span>} />
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <li><StatCard label="Orders" icon={ShoppingBag} value={customer.orders} /></li>
        <li><StatCard label="Delivered" icon={PackageCheck} value={customer.delivered} /></li>
        <li><StatCard label="Spent (delivered)" icon={Banknote} value={formatPrice(customer.totalSpent)} /></li>
        <li><StatCard label="Cancelled or returned" icon={Undo2} value={`${customer.cancelled + customer.returned}${rate !== null ? ` (${rate}%)` : ""}`}
          tone={rate !== null && rate >= RISK_RATE ? "warning" : "neutral"} /></li>
      </ul>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="flex min-w-0 flex-col gap-3">
          <h2 className="text-base font-semibold">Orders</h2>
          <DataList
            rows={orderRows}
            rowKey={(o) => o.orderNumber}
            caption="This customer's orders"
            titleLabel="Order"
            title={(o) => ({ text: o.orderNumber, href: `/admin/orders/${o.orderNumber}`, meta: <TimeAgo iso={o.placedAt} /> })}
            badges={(o) => [{ tone: statusTone(o.status), label: statusLabel(o.status) }]}
            columns={[{ key: "total", label: "Total", render: (o) => formatPrice(o.total), align: "end", onCard: true }]}
            empty={{ icon: ShoppingBag, title: "No orders" }}
          />
        </section>
        <aside className="flex min-w-0 flex-col gap-5">
          <FormSection title="Staff note" help="Never shown to the customer.">
            <NoteForm label="Staff note" idName="customerId" idValue={customer.id} defaultValue={customer.note} action={saveCustomerNote} />
          </FormSection>
          <FormSection title="Courier history">
            <CourierLinks phone={customer.phone} />
          </FormSection>
          <FormSection title="Block" help="A blocked phone cannot place website orders.">
            {block ? (
              <div className="flex flex-wrap items-center gap-2 text-sm">Blocked: {block.reason}
                <UnblockButton id={block.id} action={unblockContact} /></div>
            ) : <BlockForm action={blockContact} preset={{ kind: "phone", value: customer.phone, label: "this phone" }} />}
          </FormSection>
        </aside>
      </div>
    </>
  );
}
