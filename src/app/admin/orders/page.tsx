import Link from "next/link";
import { SignOutButton } from "@/features/admin/components/SignOutButton";
import { signOut } from "@/features/admin/server/login";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Orders" };

// The orders screen (docs/ADMIN.md section 4.1) is built in its own task; this is the post-login landing.
export default async function AdminOrdersPage() {
  const staff = await requireStaff();
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Orders</h1>
        <SignOutButton action={signOut} />
      </div>
      <p className="text-sm text-text-muted">Signed in as {staff.fullName}</p>
      <Link href="/admin/products" className="text-sm text-accent-text underline">Products</Link>
    </div>
  );
}
