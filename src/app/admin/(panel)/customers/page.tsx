import { buttonClass, inputClass, labelClass } from "@/features/admin/components/classes";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { Pager } from "@/features/admin/components/Pager";
import { CustomerList } from "@/features/admin/customers/components/CustomerList";
import { listCustomers, PAGE_SIZE } from "@/features/admin/customers/server/queries";
import { requireStaff } from "@/features/admin/server/session";
import { z } from "zod";

export const metadata = { title: "Customers" };

const querySchema = z.object({
  q: z.string().trim().max(60).catch(""),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AdminCustomersPage({ searchParams }: Props) {
  await requireStaff();
  const query = querySchema.parse(await searchParams);
  const { rows, total } = await listCustomers(query.page, query.q);
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Customers" />
      <form method="get" className="flex flex-wrap items-end gap-3">
        <label className={`${labelClass} min-w-0 flex-1`}>
          Phone or name
          <input name="q" type="search" defaultValue={query.q} maxLength={60} className={inputClass} />
        </label>
        <button type="submit" className={buttonClass}>Search</button>
      </form>
      <p className="text-sm text-text-muted">{total} customer(s)</p>
      <CustomerList rows={rows} />
      <Pager page={query.page} total={total} pageSize={PAGE_SIZE}
        href={(p) => `?${new URLSearchParams({ q: query.q, page: String(p) })}`} />
    </div>
  );
}
