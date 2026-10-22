import "server-only";
import { createSessionClient } from "@/lib/supabase/server";

// Reads for /admin/categories (docs/ADMIN.md 4.8). Admin RLS: inactive rows are included.
// Callers have already run requireStaff().

export type CategoryRow = {
  id: number;
  parentId: number | null;
  name: string;
  slug: string;
  code: string;
  groupLabel: string | null;
  sortOrder: number;
  active: boolean;
};

export type CategoryDetail = CategoryRow & {
  intro: string;
  seoTitle: string;
  sizeChartUrl: string | null;
  parentName: string | null;
  parentSlug: string | null;
  /** Products use this category or one under it: the SKU code is locked (SKU.md rule 8). */
  codeLocked: boolean;
  /** No subcategories: products sit here, so it has size sets and filters. */
  isLeaf: boolean;
  sizeSets: { code: string; name: string; allowed: boolean; isDefault: boolean }[];
  filterGroups: {
    id: number;
    name: string;
    slug: string;
    sortOrder: number;
    options: { id: number; label: string; slug: string; sortOrder: number }[];
  }[];
};

const toRow = (c: {
  id: number; parent_id: number | null; name: string; slug: string; code: string;
  group_label: string | null; sort_order: number; active: boolean;
}): CategoryRow => ({
  id: c.id, parentId: c.parent_id, name: c.name, slug: c.slug, code: c.code,
  groupLabel: c.group_label, sortOrder: c.sort_order, active: c.active,
});

/** Every category in navbar order (top levels, each followed by its subcategories). */
export async function listCategories(): Promise<CategoryRow[]> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, parent_id, name, slug, code, group_label, sort_order, active")
    .order("sort_order")
    .order("id");
  if (error) throw new Error(`listCategories: ${error.message}`);
  return data.map(toRow);
}

/** Live products per category id (the tree's count column); a few hundred rows at most. */
export async function productCounts(): Promise<Map<number, number>> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.from("products").select("category_id").is("deleted_at", null);
  if (error) throw new Error(`productCounts: ${error.message}`);
  const counts = new Map<number, number>();
  for (const p of data) counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1);
  return counts;
}

export async function getCategory(id: number): Promise<CategoryDetail | null> {
  const supabase = await createSessionClient();
  const { data: c } = await supabase
    .from("categories")
    .select("id, parent_id, name, slug, code, group_label, sort_order, active, intro, seo_title, size_chart_url")
    .eq("id", id)
    .maybeSingle();
  if (!c) return null;

  const [parent, children, sets, allowed, groups] = await Promise.all([
    c.parent_id ? supabase.from("categories").select("name, slug").eq("id", c.parent_id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("categories").select("id").eq("parent_id", id),
    supabase.from("size_sets").select("code, name").order("code"),
    supabase.from("category_size_sets").select("size_set, sort_order").eq("category_id", id).order("sort_order"),
    supabase
      .from("filter_groups")
      .select("id, name, slug, sort_order, filter_options(id, label, slug, sort_order)")
      .eq("category_id", id)
      .order("sort_order")
      .order("id"),
  ]);
  const childIds = (children.data ?? []).map((ch) => ch.id);
  const { count } = await supabase
    .from("products")
    .select("id", { count: "exact", head: true })
    .in("category_id", [id, ...childIds]);

  const allowedSets = allowed.data ?? [];
  return {
    ...toRow(c),
    intro: c.intro ?? "",
    seoTitle: c.seo_title ?? "",
    sizeChartUrl: c.size_chart_url,
    parentName: parent.data?.name ?? null,
    parentSlug: parent.data?.slug ?? null,
    codeLocked: (count ?? 0) > 0,
    isLeaf: childIds.length === 0,
    sizeSets: (sets.data ?? []).map((s) => ({
      code: s.code,
      name: s.name,
      allowed: allowedSets.some((a) => a.size_set === s.code),
      isDefault: allowedSets[0]?.size_set === s.code,
    })),
    filterGroups: (groups.data ?? []).map((g) => ({
      id: g.id,
      name: g.name,
      slug: g.slug,
      sortOrder: g.sort_order,
      options: [...g.filter_options]
        .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
        .map((o) => ({ id: o.id, label: o.label, slug: o.slug, sortOrder: o.sort_order })),
    })),
  };
}
