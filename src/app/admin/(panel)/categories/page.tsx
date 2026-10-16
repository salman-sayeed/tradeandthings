import { CategoryTree } from "@/features/admin/categories/components/CategoryTree";
import { NewCategoryForm } from "@/features/admin/categories/components/NewCategoryForm";
import { createCategory } from "@/features/admin/categories/server/actions";
import { listCategories } from "@/features/admin/categories/server/queries";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Categories" };

// Category tree and a form to add one (docs/ADMIN.md 4.8). Details, size sets and filter
// groups are on each category's own page.
export default async function AdminCategoriesPage() {
  await requireStaff();
  const categories = await listCategories();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Categories" />
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Add a category</h2>
        <p className="text-sm text-text-muted">The SKU code is part of every product SKU (docs/SKU.md) and is locked once a product uses it.</p>
        <NewCategoryForm parents={categories.filter((c) => c.parentId === null)} action={createCategory} />
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">All categories</h2>
        <CategoryTree categories={categories} />
      </section>
    </div>
  );
}
