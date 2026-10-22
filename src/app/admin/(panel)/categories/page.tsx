import { Plus } from "lucide-react";
import { CategoryTree } from "@/features/admin/categories/components/CategoryTree";
import { NewCategoryForm } from "@/features/admin/categories/components/NewCategoryForm";
import { createCategory, moveCategory } from "@/features/admin/categories/server/actions";
import { listCategories, productCounts } from "@/features/admin/categories/server/queries";
import { EditPanel } from "@/features/admin/components/EditPanel";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Categories" };

type Props = { searchParams: Promise<{ new?: string }> };

// The category tree in navbar order (docs/ADMIN.md 4.8, ADMIN-UI.md 4): reorder with up and
// down, add in a side panel; details, size sets and filters are on each category's page.
export default async function AdminCategoriesPage({ searchParams }: Props) {
  await requireStaff();
  const [categories, counts, { new: adding }] = await Promise.all([listCategories(), productCounts(), searchParams]);
  return (
    <>
      <PageHeader title="Categories" help="The shop's navbar order. Up and down move a category among its siblings."
        action={{ href: "?new=1", label: "Add category", icon: Plus }} />
      <CategoryTree categories={categories} counts={counts} move={moveCategory} />
      {adding ? (
        <EditPanel title="Add a category" closeHref="/admin/categories">
          <NewCategoryForm parents={categories.filter((c) => c.parentId === null)} action={createCategory} />
        </EditPanel>
      ) : null}
    </>
  );
}
