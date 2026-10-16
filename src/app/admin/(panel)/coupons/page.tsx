import { buttonClass, inputClass, labelClass } from "@/features/admin/components/classes";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { Pager } from "@/features/admin/components/Pager";
import { CouponForm } from "@/features/admin/coupons/components/CouponForm";
import { CouponList } from "@/features/admin/coupons/components/CouponList";
import { listQuerySchema } from "@/features/admin/coupons/schemas";
import { saveCoupon, setCouponActive } from "@/features/admin/coupons/server/actions";
import { listCoupons, PAGE_SIZE } from "@/features/admin/coupons/server/queries";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Coupons" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Coupons: list with uses so far, create, edit, disable (docs/ADMIN.md 4.10, CHECKOUT.md 7).
export default async function AdminCouponsPage({ searchParams }: Props) {
  await requireStaff();
  const query = listQuerySchema.parse(await searchParams);
  const { rows, total } = await listCoupons(query.page, query.q);
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Coupons" />
      <section className="flex flex-col gap-3">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <label className={`${labelClass} min-w-0 flex-1`}>
            Find a code
            <input name="q" type="search" defaultValue={query.q} maxLength={30} className={inputClass} />
          </label>
          <button type="submit" className={buttonClass}>Search</button>
        </form>
        <CouponList rows={rows} toggle={setCouponActive} />
        <Pager page={query.page} total={total} pageSize={PAGE_SIZE}
          href={(p) => `?${new URLSearchParams({ q: query.q, page: String(p) })}`} />
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">New coupon</h2>
        <CouponForm action={saveCoupon} />
      </section>
    </div>
  );
}
