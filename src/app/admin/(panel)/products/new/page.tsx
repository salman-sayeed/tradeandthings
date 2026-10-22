import { PageHeader } from "@/features/admin/components/PageHeader";
import { ProductForm } from "@/features/admin/products/components/ProductForm";
import { createImageUpload, saveProduct } from "@/features/admin/products/server/actions";
import { getFormOptions } from "@/features/admin/products/server/queries";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "New product" };

type Props = { searchParams: Promise<{ tab?: string }> };

export default async function NewProductPage({ searchParams }: Props) {
  await requireStaff();
  const [options, { tab }] = await Promise.all([getFormOptions(), searchParams]);
  return (
    <>
      <PageHeader title="New product" breadcrumbs={[{ href: "/admin/products", label: "Products" }]}
        help="Start on Details with the category, style, colour and size set; the SKUs follow from them." />
      <ProductForm options={options} product={null} save={saveProduct} createUpload={createImageUpload} initialTab={tab} />
    </>
  );
}
