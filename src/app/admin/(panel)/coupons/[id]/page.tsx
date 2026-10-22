import { redirect } from "next/navigation";
import { requireStaff } from "@/features/admin/server/session";

type Props = { params: Promise<{ id: string }> };

// A coupon now opens in the Settings > Coupons side panel (ADMIN-UI.md 4); old links still work.
export default async function AdminCouponRedirect({ params }: Props) {
  await requireStaff();
  const id = Number((await params).id);
  redirect(Number.isSafeInteger(id) && id > 0 ? `/admin/settings?tab=coupons&edit=${id}` : "/admin/settings?tab=coupons");
}
