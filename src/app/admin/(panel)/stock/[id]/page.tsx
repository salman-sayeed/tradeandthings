import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { AdjustForm } from "@/features/admin/stock/components/AdjustForm";
import { MovementList } from "@/features/admin/stock/components/MovementList";
import { adjustStock } from "@/features/admin/stock/server/actions";
import { getStockOptions, getVariantStock } from "@/features/admin/stock/server/queries";
import { requireStaff } from "@/features/admin/server/session";
import { todayInDhaka } from "@/lib/format-date";

export const metadata = { title: "Stock" };

type Props = { params: Promise<{ id: string }> };

export default async function AdminVariantStockPage({ params }: Props) {
  await requireStaff();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [variant, options] = await Promise.all([getVariantStock(id), getStockOptions()]);
  if (!variant) notFound();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={`${variant.productName} · ${variant.sizeLabel}`} breadcrumbs={[{ href: "/admin/stock", label: "Stock" }]} />
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm">
        <span className="font-mono">{variant.sku}</span>
        <span className="text-2xl font-semibold">{variant.stock} in stock</span>
        {variant.active ? null : <span className="text-warning">This size is switched off</span>}
        <Link href={`/admin/products/${variant.productId}`} className="text-accent-text underline">Edit product</Link>
      </div>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Adjust</h2>
        <AdjustForm variantId={variant.id} options={options} today={todayInDhaka()} action={adjustStock} />
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Recent movements</h2>
        <MovementList movements={variant.movements} />
      </section>
    </div>
  );
}
