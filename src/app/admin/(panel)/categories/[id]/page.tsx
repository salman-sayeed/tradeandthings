import { notFound } from "next/navigation";
import { CategoryForm } from "@/features/admin/categories/components/CategoryForm";
import { FilterGroupsEditor } from "@/features/admin/categories/components/FilterGroupsEditor";
import { SizeSetsForm } from "@/features/admin/categories/components/SizeSetsForm";
import {
  deleteFilterGroup, deleteFilterOption, saveFilterGroup, saveFilterOption, saveSizeSets, updateCategory,
} from "@/features/admin/categories/server/actions";
import { getCategory } from "@/features/admin/categories/server/queries";
import { FormSection } from "@/features/admin/components/FormSection";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { StatusBadge } from "@/features/admin/components/StatusBadge";
import { activeTab, Tabs } from "@/features/admin/components/Tabs";
import { createImageUpload } from "@/features/admin/products/server/actions";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Edit category" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> };

const TABS = ["details", "sizes", "filters"] as const;

// One category (docs/ADMIN.md 4.8, ADMIN-UI.md 4): Details, and for categories that hold
// products (no subcategories) Size sets and Filters, each its own tab and form.
export default async function AdminCategoryPage({ params, searchParams }: Props) {
  await requireStaff();
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();
  const [category, { tab: rawTab }] = await Promise.all([getCategory(id), searchParams]);
  if (!category) notFound();
  const tab = category.isLeaf ? activeTab(rawTab, TABS) : "details";

  return (
    <>
      <PageHeader
        title={category.name}
        breadcrumbs={[{ href: "/admin/categories", label: "Categories" }, ...(category.parentId && category.parentName ? [{ href: `/admin/categories/${category.parentId}`, label: category.parentName }] : [])]}
        badges={category.active ? <StatusBadge tone="success" label="Shown" /> : <StatusBadge label="Hidden" />}
        help={category.isLeaf ? undefined : "Size sets and filters are set on each subcategory."}
      />
      {category.isLeaf ? (
        <Tabs label="Category sections" active={tab} hrefFor={(k) => (k === "details" ? `/admin/categories/${id}` : `?tab=${k}`)}
          tabs={[
            { key: "details", label: "Details" },
            { key: "sizes", label: "Size sets", count: category.sizeSets.filter((s) => s.allowed).length },
            { key: "filters", label: "Filters", count: category.filterGroups.length },
          ]} />
      ) : null}
      {tab === "details" ? (
        <CategoryForm category={category} action={updateCategory} createUpload={createImageUpload} />
      ) : tab === "sizes" ? (
        <FormSection title="Size sets" help="The sizes this category's products may use. The first ticked set is the product form's default.">
          <SizeSetsForm category={category} action={saveSizeSets} />
        </FormSection>
      ) : (
        <FormSection title="Filter groups" help="The filters shoppers see on this category's page. Deleting a group or an option removes it from every product.">
          <FilterGroupsEditor category={category} saveGroup={saveFilterGroup} deleteGroup={deleteFilterGroup}
            saveOption={saveFilterOption} deleteOption={deleteFilterOption} />
        </FormSection>
      )}
    </>
  );
}
