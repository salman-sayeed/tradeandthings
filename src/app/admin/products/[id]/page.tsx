import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductForm } from "@/features/admin/products/components/ProductForm";
import { RemoveButton } from "@/features/admin/products/components/RemoveButton";
import { createImageUpload, removeProduct, restoreProduct, saveProduct } from "@/features/admin/products/server/actions";
import { getFormOptions, getProduct } from "@/features/admin/products/server/queries";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Edit product" };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
};

export default async function EditProductPage({ params, searchParams }: Props) {
  await requireStaff();
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();
  const [product, options, { saved }] = await Promise.all([getProduct(id), getFormOptions(), searchParams]);
  if (!product) notFound();

  return (
    <div className="flex flex-col gap-4">
      <Link href="/admin/products" className="text-sm text-text-muted">← Products</Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{product.name}</h1>
        <RemoveButton removed={product.removed} action={(product.removed ? restoreProduct : removeProduct).bind(null, product.id)} />
      </div>
      {product.removed ? <p className="text-sm text-warning">Removed: not shown in the shop.</p> : null}
      {saved ? <p role="status" className="text-sm text-success">Saved.</p> : null}
      {/* key: a fresh form after each save, so the state matches what the database now holds */}
      <ProductForm key={JSON.stringify(product)} options={options} product={product} save={saveProduct} createUpload={createImageUpload} />
    </div>
  );
}
