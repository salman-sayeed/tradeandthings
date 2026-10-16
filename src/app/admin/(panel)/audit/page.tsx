import { AuditFilters } from "@/features/admin/audit/components/AuditFilters";
import { AuditList } from "@/features/admin/audit/components/AuditList";
import { auditQuerySchema } from "@/features/admin/audit/schemas";
import { listAudit, listStaffEmails, PAGE_SIZE } from "@/features/admin/audit/server/queries";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { Pager } from "@/features/admin/components/Pager";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Audit log" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Audit log (docs/ADMIN.md 4.13), System Admin only and read only: every admin change, logins
// and failed logins.
export default async function AdminAuditPage({ searchParams }: Props) {
  await requireStaff("system_admin");
  const query = auditQuerySchema.parse(await searchParams);
  const [{ rows, total }, staff] = await Promise.all([listAudit(query), listStaffEmails()]);
  const params = (page: number) =>
    `?${new URLSearchParams({
      ...(query.person ? { person: query.person } : {}),
      ...(query.action ? { action: query.action } : {}),
      ...(query.from ? { from: query.from } : {}),
      ...(query.to ? { to: query.to } : {}),
      page: String(page),
    })}`;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Audit log" />
      <AuditFilters query={query} staff={staff} />
      <p className="text-sm text-text-muted">{total} entr{total === 1 ? "y" : "ies"}</p>
      <AuditList rows={rows} />
      <Pager page={query.page} total={total} pageSize={PAGE_SIZE} href={params} />
    </div>
  );
}
