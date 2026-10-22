import { ExternalLink, RotateCcw, Trash2 } from "lucide-react";
import { notFound } from "next/navigation";
import { buttonClass } from "@/features/admin/components/classes";
import { MoreMenu } from "@/features/admin/components/MoreMenu";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { StatusBadge } from "@/features/admin/components/StatusBadge";
import { ProductForm } from "@/features/admin/products/components/ProductForm";
import { createImageUpload, saveProduct, setProductsRemoved } from "@/features/admin/products/server/actions";
import { getFormOptions, getProduct } from "@/features/admin/products/server/queries";
import { requireStaff } from "@/features/admin/server/session";
import { publicEnv } from "@/lib/env";

export const metadata = { title: "Edit product" };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
};

// One product (docs/ADMIN.md 4.6, ADMIN-UI.md 4): the form in five tabs, Remove or Restore in More.
export default async function EditProductPage({ params, searchParams }: Props) {
  await requireStaff();
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();
  const [product, options, { tab }] = await Promise.all([getProduct(id), getFormOptions(), searchParams]);
  if (!product) notFound();
  const shopUrl = new URL(`/product/${product.slug}`, publicEnv.NEXT_PUBLIC_SITE_URL).toString();

  return (
    <>
      <PageHeader
        title={product.name}
        breadcrumbs={[{ href: "/admin/products", label: "Products" }]}
        badges={product.removed ? <StatusBadge label="Removed: not in the shop" /> : <StatusBadge tone="success" label="Live" />}
        help={product.productCode}
      >
        {product.removed ? null : (
          <a href={shopUrl} target="_blank" rel="noreferrer" className={buttonClass}><ExternalLink aria-hidden size={16} /> View in shop</a>
        )}
        <MoreMenu label="More actions for this product" items={[product.removed
          ? { label: "Restore to shop", icon: RotateCcw, action: setProductsRemoved, fields: { ids: product.id, op: "restore" } }
          : { label: "Remove from shop", icon: Trash2, danger: true, action: setProductsRemoved, fields: { ids: product.id, op: "remove" },
              confirm: { title: `Remove ${product.name}?`, body: "It leaves the shop but stays in the database and in past orders. You can restore it.", confirmLabel: "Remove", tone: "danger" } }]} />
      </PageHeader>
      {/* key: a fresh form after each save, so the state matches what the database now holds */}
      <ProductForm key={JSON.stringify(product)} options={options} product={product} save={saveProduct} createUpload={createImageUpload} initialTab={tab} />
    </>
  );
}
