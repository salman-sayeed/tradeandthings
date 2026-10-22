import { redirect } from "next/navigation";
import { requireStaff } from "@/features/admin/server/session";

// Consignments moved to a tab of the stock screen (ADMIN-UI.md 4); old links still work.
export default async function AdminConsignmentsPage() {
  await requireStaff();
  redirect("/admin/stock?tab=consignments");
}
