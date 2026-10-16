import Link from "next/link";
import { SignOutButton } from "@/features/admin/components/SignOutButton";
import { signOut } from "@/features/admin/server/login";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Dashboard" };

// Landing page after login (docs/ADMIN.md section 4.1). The counts and the order alert switch
// are built in their own task; until then it links to the screens that exist.
export default async function AdminDashboardPage() {
  const staff = await requireStaff();
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <SignOutButton action={signOut} />
      </div>
      <p className="text-sm text-text-muted">Signed in as {staff.fullName}</p>
      <nav className="flex gap-4 text-sm">
        <Link href="/admin/orders" className="text-accent-text underline">Orders</Link>
        <Link href="/admin/products" className="text-accent-text underline">Products</Link>
        <Link href="/admin/stock" className="text-accent-text underline">Stock</Link>
      </nav>
    </div>
  );
}
