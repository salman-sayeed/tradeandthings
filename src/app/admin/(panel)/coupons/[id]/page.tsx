import { notFound } from "next/navigation";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { CouponForm } from "@/features/admin/coupons/components/CouponForm";
import { saveCoupon } from "@/features/admin/coupons/server/actions";
import { getCoupon } from "@/features/admin/coupons/server/queries";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Edit coupon" };

type Props = { params: Promise<{ id: string }> };

export default async function AdminCouponPage({ params }: Props) {
  await requireStaff();
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();
  const coupon = await getCoupon(id);
  if (!coupon) notFound();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={coupon.code} breadcrumbs={[{ href: "/admin/coupons", label: "Coupons" }]} />
      <CouponForm coupon={coupon} action={saveCoupon} />
    </div>
  );
}
