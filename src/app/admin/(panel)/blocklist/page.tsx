import { z } from "zod";
import { BlockForm } from "@/features/admin/blocklist/components/BlockForm";
import { BlockList } from "@/features/admin/blocklist/components/BlockList";
import { blockContact, unblockContact } from "@/features/admin/blocklist/server/actions";
import { listBlocks, PAGE_SIZE } from "@/features/admin/blocklist/server/queries";
import { buttonClass, inputClass, labelClass } from "@/features/admin/components/classes";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { Pager } from "@/features/admin/components/Pager";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Blocklist" };

const querySchema = z.object({
  q: z.string().trim().max(60).catch(""),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AdminBlocklistPage({ searchParams }: Props) {
  await requireStaff();
  const query = querySchema.parse(await searchParams);
  const { rows, total } = await listBlocks(query.page, query.q);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Blocklist" />
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Block a phone or IP</h2>
        <p className="text-sm text-text-muted">Blocked phones and IPs cannot place website orders.</p>
        <BlockForm action={blockContact} />
      </section>
      <section className="flex flex-col gap-3">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <label className={`${labelClass} min-w-0 flex-1`}>
            Find a phone or IP
            <input name="q" type="search" defaultValue={query.q} maxLength={60} className={inputClass} />
          </label>
          <button type="submit" className={buttonClass}>Search</button>
        </form>
        <p className="text-sm text-text-muted">{total} entr{total === 1 ? "y" : "ies"}</p>
        <BlockList rows={rows} unblock={unblockContact} />
        <Pager page={query.page} total={total} pageSize={PAGE_SIZE}
          href={(p) => `?${new URLSearchParams({ q: query.q, page: String(p) })}`} />
      </section>
    </div>
  );
}
