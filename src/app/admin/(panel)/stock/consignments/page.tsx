import { PageHeader } from "@/features/admin/components/PageHeader";
import { Pager } from "@/features/admin/components/Pager";
import { ConsignmentForm } from "@/features/admin/stock/components/ConsignmentForm";
import { ConsignmentList } from "@/features/admin/stock/components/ConsignmentList";
import { pageQuerySchema } from "@/features/admin/stock/schemas";
import { createConsignment } from "@/features/admin/stock/server/actions";
import { getStockOptions, listConsignments, PAGE_SIZE } from "@/features/admin/stock/server/queries";
import { requireStaff } from "@/features/admin/server/session";
import { todayInDhaka } from "@/lib/format-date";

export const metadata = { title: "Consignments" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AdminConsignmentsPage({ searchParams }: Props) {
  await requireStaff();
  const { page } = pageQuerySchema.parse(await searchParams);
  const [{ rows, total }, options] = await Promise.all([listConsignments(page), getStockOptions()]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Consignments" breadcrumbs={[{ href: "/admin/stock", label: "Stock" }]} />
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">New consignment</h2>
        <ConsignmentForm origins={options.origins} today={todayInDhaka()} action={createConsignment} />
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">All consignments</h2>
        <ConsignmentList rows={rows} />
        <Pager page={page} total={total} pageSize={PAGE_SIZE} href={(p) => `?page=${p}`} />
      </section>
    </div>
  );
}
