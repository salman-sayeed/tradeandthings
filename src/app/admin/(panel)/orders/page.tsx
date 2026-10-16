import { PageHeader } from "@/features/admin/components/PageHeader";
import { Pager } from "@/features/admin/components/Pager";
import { OrderFilters } from "@/features/admin/orders/components/OrderFilters";
import { OrderList } from "@/features/admin/orders/components/OrderList";
import { orderListQuerySchema } from "@/features/admin/orders/schemas";
import { getOrderOptions, listOrders, PAGE_SIZE } from "@/features/admin/orders/server/queries";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Orders" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AdminOrdersPage({ searchParams }: Props) {
  await requireStaff();
  const query = orderListQuerySchema.parse(await searchParams);
  const [{ rows, total }, options] = await Promise.all([listOrders(query), getOrderOptions()]);
  const params = Object.fromEntries(
    Object.entries({ q: query.q, status: query.status, payment: query.payment, method: query.method, channel: query.channel, date: query.date })
      .filter((e): e is [string, string] => !!e[1]),
  );
  const href = (page: number) => `?${new URLSearchParams({ ...params, page: String(page) })}`;
  const labels = (list: { code: string; label: string }[]) => Object.fromEntries(list.map((o) => [o.code, o.label]));

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Orders" />
      <OrderFilters query={query} methods={options.methods} channels={options.channels} />
      <p className="text-sm text-text-muted">
        {total} order(s){query.status === "pending_confirmation" ? " waiting for confirmation, oldest first" : ""}
      </p>
      <OrderList rows={rows} methods={labels(options.methods)} channels={labels(options.channels)} />
      <Pager page={query.page} total={total} pageSize={PAGE_SIZE} href={href} />
    </div>
  );
}
