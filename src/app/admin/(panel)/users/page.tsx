import { ActionForm } from "@/features/admin/components/ActionForm";
import { buttonClass } from "@/features/admin/components/classes";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { requireStaff } from "@/features/admin/server/session";
import { InviteForm } from "@/features/admin/staff/components/InviteForm";
import { StaffList } from "@/features/admin/staff/components/StaffList";
import {
  inviteAdmin, logOutAllStaff, logOutStaff, resetStaffTwoFactor, sendPasswordReset, setStaffActive,
} from "@/features/admin/staff/server/actions";
import { listStaff } from "@/features/admin/staff/server/queries";

export const metadata = { title: "Staff" };

// Staff (docs/ADMIN.md 4.12), System Admin only: everyone else gets a 404.
export default async function AdminStaffPage() {
  const me = await requireStaff("system_admin");
  const rows = await listStaff();
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Staff">
        <ActionForm action={logOutAllStaff} confirm="Log out every staff member except you?" className="flex flex-col items-end gap-1">
          <button type="submit" className={`${buttonClass} text-danger`}>Log out all admins</button>
        </ActionForm>
      </PageHeader>
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Add admin</h2>
        <p className="text-sm text-text-muted">They get an email link to set a password, then set up their authenticator app at the first login.</p>
        <InviteForm action={inviteAdmin} />
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Everyone</h2>
        <StaffList rows={rows} myUserId={me.userId}
          actions={{ setActive: setStaffActive, sendReset: sendPasswordReset, resetTwoFactor: resetStaffTwoFactor, logOut: logOutStaff }} />
      </section>
    </div>
  );
}
