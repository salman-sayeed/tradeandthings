import { ACTION_LABELS } from "@/features/admin/audit/changes";
import { AuditList } from "@/features/admin/audit/components/AuditList";
import { auditQuerySchema } from "@/features/admin/audit/schemas";
import { listAudit, PAGE_SIZE } from "@/features/admin/audit/server/queries";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { Pager } from "@/features/admin/components/Pager";
import { Toolbar } from "@/features/admin/components/Toolbar";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Audit log" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Audit log (docs/ADMIN.md 4.13, ADMIN-UI.md 4), System Admin only and read only: every admin
// change, logins and failed logins. Each entry opens to its changed fields.
export default async function AdminAuditPage({ searchParams }: Props) {
  await requireStaff("system_admin");
  const query = auditQuerySchema.parse(await searchParams);
  const { rows, total } = await listAudit(query);
  const current = { person: query.person, action: query.action, from: query.from ?? "", to: query.to ?? "" };
  const href = (page: number) => `?${new URLSearchParams(Object.entries({ ...current, page: String(page) }).filter(([, v]) => v))}`;
  return (
    <>
      <PageHeader title="Audit log" help="Every change in the admin, with who, when, and the old and new values. Logins and failed logins too." />
      <Toolbar
        search={{ name: "person", placeholder: "Person's email (also failed logins)", value: query.person, label: "Person" }}
        filters={[
          { name: "action", label: "Action", value: query.action, options: [{ value: "", label: "Any action" }, ...Object.entries(ACTION_LABELS).map(([value, label]) => ({ value, label }))] },
          { name: "from", label: "From", kind: "date", value: query.from ?? "", options: [] },
          { name: "to", label: "To", kind: "date", value: query.to ?? "", options: [] },
        ]}
        total={total}
        noun={["entry", "entries"]}
      />
      <AuditList rows={rows} />
      <Pager page={query.page} total={total} pageSize={PAGE_SIZE} href={href} />
    </>
  );
}
