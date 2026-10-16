import { AdminShell } from "@/features/admin/components/AdminShell";
import { requireStaff } from "@/features/admin/server/session";

// Every staff screen except the login steps: sidebar (phone: top bar and drawer) with the live
// order count (ADMIN.md sections 1 and 4.2). The layout reads the session only for the name and
// which groups to show; each page still checks access itself with requireStaff().
export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  return (
    <AdminShell staffName={staff.fullName} roles={staff.roles}>
      {children}
    </AdminShell>
  );
}
