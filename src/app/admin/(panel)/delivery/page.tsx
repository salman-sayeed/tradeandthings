import { redirect } from "next/navigation";
import { requireStaff } from "@/features/admin/server/session";

// Delivery moved to a tab of Settings (ADMIN-UI.md 4, owner Oct 22); old links still work.
export default async function AdminDeliveryRedirect() {
  await requireStaff();
  redirect("/admin/settings?tab=delivery");
}
