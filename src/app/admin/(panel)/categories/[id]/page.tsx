import { notFound } from "next/navigation";
import { CategoryForm } from "@/features/admin/categories/components/CategoryForm";
import { FilterGroupsEditor } from "@/features/admin/categories/components/FilterGroupsEditor";
import { SizeSetsForm } from "@/features/admin/categories/components/SizeSetsForm";
import {
  deleteFilterGroup, deleteFilterOption, saveFilterGroup, saveFilterOption, saveSizeSets, updateCategory,
} from "@/features/admin/categories/server/actions";
import { getCategory } from "@/features/admin/categories/server/queries";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { createImageUpload } from "@/features/admin/products/server/actions";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Edit category" };

type Props = { params: Promise<{ id: string }> };

// One category (docs/ADMIN.md 4.8). Categories that hold products (no subcategories) also get
// their size sets and filter groups.
export default async function AdminCategoryPage({ params }: Props) {
  await requireStaff();
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();
  const category = await getCategory(id);
  if (!category) notFound();
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={category.name} breadcrumbs={[{ href: "/admin/categories", label: "Categories" }]} />
      <CategoryForm category={category} action={updateCategory} createUpload={createImageUpload} />
      {category.isLeaf ? (
        <>
          <section className="flex flex-col gap-2">
            <h2 className="text-lg font-semibold">Size sets</h2>
            <SizeSetsForm category={category} action={saveSizeSets} />
          </section>
          <section className="flex flex-col gap-2">
            <h2 className="text-lg font-semibold">Filter groups</h2>
            <FilterGroupsEditor category={category} saveGroup={saveFilterGroup} deleteGroup={deleteFilterGroup}
              saveOption={saveFilterOption} deleteOption={deleteFilterOption} />
          </section>
        </>
      ) : (
        <p className="text-sm text-text-muted">Size sets and filters are set on each subcategory.</p>
      )}
    </div>
  );
}
