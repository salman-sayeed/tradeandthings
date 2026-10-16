import Link from "next/link";
import { ProductForm } from "@/features/admin/products/components/ProductForm";
import { createImageUpload, saveProduct } from "@/features/admin/products/server/actions";
import { getFormOptions } from "@/features/admin/products/server/queries";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "New product" };

export default async function NewProductPage() {
  await requireStaff();
  const options = await getFormOptions();
  return (
    <div className="flex flex-col gap-4">
      <Link href="/admin/products" className="text-sm text-text-muted">← Products</Link>
      <h1 className="text-2xl font-semibold">New product</h1>
      <ProductForm options={options} product={null} save={saveProduct} createUpload={createImageUpload} />
    </div>
  );
}
