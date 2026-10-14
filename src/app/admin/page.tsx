import { redirect } from "next/navigation";
import { requireStaff } from "@/features/admin/server/session";

export default async function AdminHome() {
  await requireStaff();
  redirect("/admin/orders");
}
