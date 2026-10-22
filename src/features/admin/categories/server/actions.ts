"use server";

import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/supabase/server";
import type { FormResult } from "../../components/useActionForm";
import { firstIssue, moveSchema } from "../../form-fields";
import { moveInOrder } from "../../reorder";
import { dbErrorMessage, refreshAfterSave, removeReplacedImages } from "../../server/save";
import { requireStaff } from "../../server/session";
import {
  createCategorySchema, deleteSchema, filterGroupSchema, filterOptionSchema, sizeSetsSchema, updateCategorySchema,
} from "../schemas";

// Writes for /admin/categories (docs/ADMIN.md 4.8). Every table here has an audit trigger.
// The navbar, home cards and listings cache categories and filters under these tags.
const TAGS = ["categories", "products"] as const;

const CATEGORY_ERRORS: Record<string, string> = {
  category_slug_reserved: "That slug is a fixed page of the shop (for example cart or search). Choose another.",
  category_code_locked: "Products already use this code, so it cannot change.",
  category_depth: "Only two levels: a subcategory cannot have subcategories.",
  category_parent_locked: "A category cannot move to another parent.",
  duplicate: "That slug or code is already used at this level.",
  in_use: "Products or home cards still use this.",
};

const fields = (formData: FormData) => Object.fromEntries(formData);

export async function createCategory(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = createCategorySchema.safeParse(fields(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const c = parsed.data;
  const supabase = await createSessionClient();
  const { data, error } = await supabase
    .from("categories")
    .insert({ parent_id: c.parentId, name: c.name, slug: c.slug, code: c.code, sort_order: c.sortOrder, group_label: c.groupLabel })
    .select("id")
    .single();
  if (error || !data) return { error: dbErrorMessage(error, CATEGORY_ERRORS, "Could not add the category.") };
  refreshAfterSave([...TAGS]);
  redirect(`/admin/categories/${data.id}`);
}

export async function updateCategory(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = updateCategorySchema.safeParse(fields(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const c = parsed.data;
  const supabase = await createSessionClient();
  const { data: old } = await supabase.from("categories").select("size_chart_url").eq("id", c.id).maybeSingle();
  const { error } = await supabase
    .from("categories")
    .update({
      name: c.name,
      slug: c.slug,
      ...(c.code ? { code: c.code } : {}),
      sort_order: c.sortOrder,
      group_label: c.groupLabel,
      intro: c.intro,
      seo_title: c.seoTitle,
      size_chart_url: c.sizeChartUrl,
      active: c.active,
    })
    .eq("id", c.id);
  if (error) return { error: dbErrorMessage(error, CATEGORY_ERRORS, "Could not save the category.") };
  await removeReplacedImages([old?.size_chart_url], [c.sizeChartUrl]);
  refreshAfterSave([...TAGS]);
  return { error: null, done: "Saved." };
}

/** Which size sets products in this category may use; the default is listed first (SKU.md 5.2). */
export async function saveSizeSets(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = sizeSetsSchema.safeParse({ ...fields(formData), sizeSets: formData.getAll("sizeSets") });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const { categoryId, sizeSets, defaultSet } = parsed.data;
  const ordered = defaultSet && sizeSets.includes(defaultSet) ? [defaultSet, ...sizeSets.filter((s) => s !== defaultSet)] : sizeSets;
  const supabase = await createSessionClient();
  const { error: delError } = await supabase
    .from("category_size_sets")
    .delete()
    .eq("category_id", categoryId)
    .not("size_set", "in", `(${ordered.join(",")})`);
  const { error } = delError
    ? { error: delError }
    : await supabase
        .from("category_size_sets")
        .upsert(ordered.map((size_set, i) => ({ category_id: categoryId, size_set, sort_order: i })));
  if (error) return { error: dbErrorMessage(error, {}, "Could not save the size sets.") };
  refreshAfterSave();
  return { error: null, done: "Size sets saved." };
}

const FILTER_ERRORS: Record<string, string> = { duplicate: "That slug is already used here." };

export async function saveFilterGroup(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = filterGroupSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const { id, categoryId, name, slug, sortOrder } = parsed.data;
  const supabase = await createSessionClient();
  const row = { category_id: categoryId, name, slug, sort_order: sortOrder };
  const { error } = id
    ? await supabase.from("filter_groups").update(row).eq("id", id)
    : await supabase.from("filter_groups").insert(row);
  if (error) return { error: dbErrorMessage(error, FILTER_ERRORS, "Could not save the filter group.") };
  refreshAfterSave([...TAGS]);
  return { error: null, done: id ? "Saved." : `Added ${name}.` };
}

/** Deletes the group, its options and every product's choice of them. */
export async function deleteFilterGroup(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = deleteSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: "Unknown filter group." };
  const supabase = await createSessionClient();
  const { error } = await supabase.from("filter_groups").delete().eq("id", parsed.data.id);
  if (error) return { error: dbErrorMessage(error, {}, "Could not delete the filter group.") };
  refreshAfterSave([...TAGS]);
  return { error: null, done: "Deleted." };
}

export async function saveFilterOption(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = filterOptionSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const { id, groupId, label, slug, sortOrder } = parsed.data;
  const supabase = await createSessionClient();
  const row = { group_id: groupId, label, slug, sort_order: sortOrder };
  const { error } = id
    ? await supabase.from("filter_options").update(row).eq("id", id)
    : await supabase.from("filter_options").insert(row);
  if (error) return { error: dbErrorMessage(error, FILTER_ERRORS, "Could not save the option.") };
  refreshAfterSave([...TAGS]);
  return { error: null, done: id ? "Saved." : `Added ${label}.` };
}

export async function deleteFilterOption(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = deleteSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: "Unknown option." };
  const supabase = await createSessionClient();
  const { error } = await supabase.from("filter_options").delete().eq("id", parsed.data.id);
  if (error) return { error: dbErrorMessage(error, {}, "Could not delete the option.") };
  refreshAfterSave([...TAGS]);
  return { error: null, done: "Deleted." };
}

/** Up or down among its siblings (the navbar order), re-spacing them 10, 20, 30 (ADMIN-UI.md 3.3). */
export async function moveCategory(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = moveSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: "Unknown category." };
  const supabase = await createSessionClient();
  const { data: me } = await supabase.from("categories").select("parent_id").eq("id", parsed.data.id).maybeSingle();
  if (!me) return { error: "Unknown category." };
  const siblings = me.parent_id === null
    ? await supabase.from("categories").select("id, sort_order").is("parent_id", null)
    : await supabase.from("categories").select("id, sort_order").eq("parent_id", me.parent_id);
  if (siblings.error) return { error: "Could not move the category. Try again." };
  const changes = moveInOrder(siblings.data.map((c) => ({ id: c.id, sortOrder: c.sort_order })), parsed.data.id, parsed.data.direction);
  for (const change of changes) {
    const { error } = await supabase.from("categories").update({ sort_order: change.sortOrder }).eq("id", change.id);
    if (error) return { error: "Could not move the category. Try again." };
  }
  refreshAfterSave([...TAGS]);
  return { error: null };
}
