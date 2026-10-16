import { AdminNav } from "@/features/admin/components/AdminNav";

// Every staff screen except the login steps: the menu with the live order count (ADMIN.md 4.2).
// Each page still checks access itself with requireStaff().
export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      <AdminNav />
      {children}
    </div>
  );
}
