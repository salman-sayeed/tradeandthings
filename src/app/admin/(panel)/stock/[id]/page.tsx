import { Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClass } from "@/features/admin/components/classes";
import { CopyButton } from "@/features/admin/components/CopyButton";
import { FormSection } from "@/features/admin/components/FormSection";
import { StatusBadge } from "@/features/admin/components/StatusBadge";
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
    <>
      <PageHeader title={`${variant.productName} · ${variant.sizeLabel}`} breadcrumbs={[{ href: "/admin/stock", label: "Stock" }]}
        badges={variant.active ? null : <StatusBadge tone="warning" label="This size is switched off" />}>
        <Link href={`/admin/products/${variant.productId}`} className={buttonClass}><Pencil aria-hidden size={16} /> Edit product</Link>
      </PageHeader>
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span><span className="text-3xl font-semibold tabular-nums">{variant.stock}</span> in stock</span>
        <span className="flex items-center gap-1 font-mono text-text-muted">{variant.sku}<CopyButton compact value={variant.sku} label={`Copy ${variant.sku}`} /></span>
      </p>
      <FormSection title="Adjust" help="+ or − with a reason. Stock in needs a consignment.">
        <AdjustForm variantId={variant.id} options={options} today={todayInDhaka()} action={adjustStock} />
      </FormSection>
      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Recent movements</h2>
        <MovementList movements={variant.movements} />
      </section>
    </>
  );
}
