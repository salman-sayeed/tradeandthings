import Link from "next/link";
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
import { badRate, statusLabel } from "@/features/admin/orders/status";
import { requireStaff } from "@/features/admin/server/session";
import { formatDateTime } from "@/lib/format-date";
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

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={customer.name} breadcrumbs={[{ href: "/admin/customers", label: "Customers" }]} />
      <div className="flex flex-col gap-1 text-sm">
        <p className="font-mono">{customer.phone}{customer.email ? ` · ${customer.email}` : ""}</p>
        <p>
          {customer.orders} order(s) · {customer.delivered} delivered · total spent {formatPrice(customer.totalSpent)}
        </p>
        <p className={rate !== null && rate >= 30 ? "font-semibold text-danger" : ""}>
          Cancelled {customer.cancelled} · returned {customer.returned}{rate !== null ? ` (${rate}%)` : ""}
        </p>
      </div>
      <CourierLinks phone={customer.phone} />

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Orders</h2>
        <ul className="flex flex-col divide-y divide-border border-y border-border text-sm">
          {customer.recentOrders.map((o) => (
            <li key={o.orderNumber}>
              <Link href={`/admin/orders/${o.orderNumber}`} className="flex flex-wrap gap-x-3 py-2">
                <span className="font-mono font-semibold">{o.orderNumber}</span>
                <span className="text-text-muted">{formatDateTime(o.placedAt)}</span>
                <span>{formatPrice(o.total)}</span>
                <span>{statusLabel(o.status)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Block</h2>
        {block ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">Blocked: {block.reason}
            <UnblockButton id={block.id} action={unblockContact} /></div>
        ) : <BlockForm action={blockContact} preset={{ kind: "phone", value: customer.phone, label: "this phone" }} />}
      </section>

      <NoteForm label="Staff note (never shown to the customer)" idName="customerId" idValue={customer.id}
        defaultValue={customer.note} action={saveCustomerNote} />
    </div>
  );
}
