import type { Metadata } from "next";
import { OrderList } from "@/features/account/components/OrderList";
import { getAccountOrders } from "@/features/account/server/queries";
import { requireCustomer } from "@/features/account/server/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My orders", robots: { index: false, follow: false } };

export default async function AccountOrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { page: raw } = await searchParams;
  const page = Math.min(Math.max(Number.parseInt(typeof raw === "string" ? raw : "1", 10) || 1, 1), 1000);
  await requireCustomer(page > 1 ? `/account/orders?page=${page}` : "/account/orders");
  const orders = await getAccountOrders(page);
  return (
    <section aria-labelledby="orders-title" className="flex flex-col gap-4">
      <h2 id="orders-title" className="text-xl font-semibold">My orders</h2>
      <OrderList rows={orders.rows} pager={{ page, pages: orders.pages }} />
    </section>
  );
}
