import { KeyRound, LogOut, Mail, Plus, ShieldOff, UserCheck, UserCog, UserX } from "lucide-react";
import { ActionForm } from "@/features/admin/components/ActionForm";
import { dangerButtonClass } from "@/features/admin/components/classes";
import { DataList } from "@/features/admin/components/DataList";
import { EditPanel } from "@/features/admin/components/EditPanel";
import { PageHeader } from "@/features/admin/components/PageHeader";
import type { RowAction } from "@/features/admin/components/RowActionButton";
import { requireStaff } from "@/features/admin/server/session";
import { InviteForm } from "@/features/admin/staff/components/InviteForm";
import {
  inviteAdmin, logOutAllStaff, logOutStaff, resetStaffTwoFactor, sendPasswordReset, setStaffActive,
} from "@/features/admin/staff/server/actions";
import { listStaff, type StaffRow } from "@/features/admin/staff/server/queries";

export const metadata = { title: "Staff" };

type Props = { searchParams: Promise<{ new?: string }> };

// Staff (docs/ADMIN.md 4.12, ADMIN-UI.md 4), System Admin only: everyone else gets a 404.
export default async function AdminStaffPage({ searchParams }: Props) {
  const me = await requireStaff("system_admin");
  const [rows, { new: adding }] = await Promise.all([listStaff(), searchParams]);

  const actionsFor = (s: StaffRow): RowAction[] => {
    if (s.userId === me.userId) return [];
    const id = { userId: s.userId };
    const items: RowAction[] = [];
    if (s.active) items.push({ label: "Log out", icon: LogOut, action: logOutStaff, fields: id,
      confirm: { title: `Log ${s.fullName} out?`, body: "Every device. They log in again with their 2FA code.", confirmLabel: "Log out", tone: "danger" } });
    items.push({ label: "Send password reset link", icon: Mail, action: sendPasswordReset, fields: id,
      confirm: { title: "Send a password reset link?", body: `To ${s.email}.`, confirmLabel: "Send link" } });
    items.push({ label: "Reset 2FA", icon: KeyRound, action: resetStaffTwoFactor, fields: id,
      confirm: { title: `Reset ${s.fullName}'s 2FA?`, body: "Their authenticator is removed; they set up a new one at their next login.", confirmLabel: "Reset 2FA", tone: "danger" } });
    if (!s.isSystemAdmin) {
      items.push(s.active
        ? { label: "Deactivate", icon: UserX, danger: true, action: setStaffActive, fields: { ...id, active: "false" },
            confirm: { title: `Deactivate ${s.fullName}?`, body: "They lose access on their next click.", confirmLabel: "Deactivate", tone: "danger" } }
        : { label: "Reactivate", icon: UserCheck, action: setStaffActive, fields: { ...id, active: "true" } });
    }
    return items;
  };

  return (
    <>
      <PageHeader title="Staff" help="Admins run the shop; only System Admins manage staff and read the audit log."
        action={{ href: "?new=1", label: "Add admin", icon: Plus }}>
        <ActionForm action={logOutAllStaff} className="contents"
          confirm={{ title: "Log out all admins?", body: "Every staff member except you is logged out of every device.", confirmLabel: "Log out all", tone: "danger", typeToConfirm: "LOG OUT" }}>
          <button type="submit" className={dangerButtonClass}><ShieldOff aria-hidden size={16} /> Log out all admins</button>
        </ActionForm>
      </PageHeader>
      <DataList<StaffRow>
        rows={rows}
        rowKey={(s) => s.userId}
        caption="Staff"
        title={(s) => ({ text: `${s.fullName}${s.userId === me.userId ? " (you)" : ""}`, meta: s.email })}
        badges={(s) => [
          { label: s.isSystemAdmin ? "System Admin" : "Admin" },
          s.hasTwoFactor ? { tone: "success", label: "2FA on" } : { tone: "warning", label: "2FA not set up" },
          s.active ? { tone: "success", label: "Active" } : { tone: "danger", label: "Deactivated" },
        ]}
        actions={actionsFor}
        empty={{ icon: UserCog, title: "No staff yet" }}
      />
      {adding ? (
        <EditPanel title="Add admin" closeHref="/admin/users">
          <p className="mb-4 text-sm text-text-muted">
            They get an email link to set a password, then set up their authenticator app at the first login. Until email (Brevo) is set up in
            production, create staff in the Supabase dashboard instead (docs/DEPLOY.md).
          </p>
          <InviteForm action={inviteAdmin} afterSave="/admin/users" />
        </EditPanel>
      ) : null}
    </>
  );
}
