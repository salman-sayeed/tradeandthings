import { Package, Search, ShoppingBag, Users } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { DataList } from "@/features/admin/components/DataList";
import { EmptyState } from "@/features/admin/components/EmptyState";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { TimeAgo } from "@/features/admin/components/TimeAgo";
import { cardClass } from "@/features/admin/components/classes";
import { listCustomers, type CustomerRow } from "@/features/admin/customers/server/queries";
import { ORDER_NUMBER, orderListQuerySchema } from "@/features/admin/orders/schemas";
import { listOrders, type OrderRow } from "@/features/admin/orders/server/queries";
import { statusLabel, statusTone } from "@/features/admin/orders/status";
import { listQuerySchema as productQuerySchema } from "@/features/admin/products/schemas";
import { listProducts, type ProductRow } from "@/features/admin/products/server/queries";
import { requireStaff } from "@/features/admin/server/session";
import { formatPrice } from "@/lib/format-price";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata = { title: "Search" };

const SHOWN = 5;
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Global search from the top bar (ADMIN-UI.md 3.9): an exact order number or SKU opens it
// straight away; anything else lists orders, customers and products, 5 each, with "See all".
export default async function AdminSearchPage({ searchParams }: Props) {
  await requireStaff();
  const q = z.string().trim().max(60).catch("").parse((await searchParams).q);
  if (!q) {
    return (
      <>
        <PageHeader title="Search" />
        <div className={cardClass}><EmptyState icon={Search} title="Search the admin" text="Type an order number, a phone, a product name or a SKU in the search box at the top." /></div>
      </>
    );
  }

  const upper = q.toUpperCase();
  if (ORDER_NUMBER.test(upper)) redirect(`/admin/orders/${upper}`);
  if (/^[A-Z0-9]+(-[A-Z0-9]+){3,}$/.test(upper)) {
    const supabase = await createSessionClient();
    const { data } = await supabase.from("variants").select("id").eq("sku", upper).maybeSingle();
    if (data) redirect(`/admin/stock/${data.id}`);
  }

  const [orders, customers, products] = await Promise.all([
    listOrders(orderListQuerySchema.parse({ q, status: "all" })),
    listCustomers(1, q),
    listProducts(productQuerySchema.parse({ q, status: "all" })),
  ]);
  const enc = encodeURIComponent(q);
  // Only the groups that found something.
  const section = (title: string, total: number, seeAll: string, list: React.ReactNode) => !total ? null : (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold">{title} <span className="font-normal text-text-muted">({total})</span></h2>
        {total > SHOWN ? <Link href={seeAll} className="text-sm text-accent-text underline">See all {total}</Link> : null}
      </div>
      {list}
    </section>
  );
  const nothing = !orders.total && !customers.total && !products.total;

  return (
    <>
      <PageHeader title={`Results for “${q}”`} help="Orders match a number or phone, customers a phone or name, products a name, code or SKU." />
      {nothing ? (
        <div className={cardClass}><EmptyState icon={Search} title="Nothing found" text="Check the spelling, or try fewer letters or digits." /></div>
      ) : (
        <>
          {section("Orders", orders.total, `/admin/orders?status=all&q=${enc}`, (
            <DataList<OrderRow> rows={orders.rows.slice(0, SHOWN)} rowKey={(o) => o.id} caption="Orders found" titleLabel="Order"
              title={(o) => ({ text: o.orderNumber, href: `/admin/orders/${o.orderNumber}`, meta: <TimeAgo iso={o.placedAt} /> })}
              badges={(o) => [{ tone: statusTone(o.status), label: statusLabel(o.status) }]}
              columns={[
                { key: "customer", label: "Customer", render: (o) => `${o.customerName} · ${o.phone}`, onCard: true },
                { key: "total", label: "Total", render: (o) => formatPrice(o.total), align: "end", onCard: true },
              ]}
              empty={{ icon: ShoppingBag, title: "No orders match" }} />
          ))}
          {section("Customers", customers.total, `/admin/customers?q=${enc}`, (
            <DataList<CustomerRow> rows={customers.rows.slice(0, SHOWN)} rowKey={(c) => c.id} caption="Customers found" titleLabel="Customer"
              title={(c) => ({ text: c.name || c.phone, href: `/admin/customers/${c.id}`, meta: c.phone })}
              columns={[{ key: "orders", label: "Orders", render: (c) => c.orders, align: "end", onCard: true }]}
              empty={{ icon: Users, title: "No customers match" }} />
          ))}
          {section("Products", products.total, `/admin/products?status=all&q=${enc}`, (
            <DataList<ProductRow> rows={products.rows.slice(0, SHOWN)} rowKey={(p) => p.id} caption="Products found" titleLabel="Product"
              title={(p) => ({ text: p.name, href: `/admin/products/${p.id}`, meta: p.productCode })}
              thumbnail={(p) => ({ src: p.thumbUrl })}
              badges={(p) => [p.removed ? { label: "Removed" } : { tone: "success", label: "Live" }]}
              columns={[{ key: "price", label: "Price", render: (p) => formatPrice(p.price), align: "end", onCard: true }]}
              empty={{ icon: Package, title: "No products match" }} />
          ))}
        </>
      )}
    </>
  );
}
