import "server-only";
import { cachedQuery } from "@/lib/cached-query";
import { createPublicClient } from "@/lib/supabase/public";
import type { CategoryNode } from "../category-scope";

/**
 * Small, rarely changing catalog data shared by the listing, search, product page and API.
 * Fallback is null, not empty: a failed first read must throw (ISR keeps the old page)
 * instead of caching a 404 for every category.
 */

/** Both levels of active categories (RLS hides inactive ones) */
export const getCategoryTree = cachedQuery(
  "catalog-category-tree",
  ["categories"],
  async (): Promise<CategoryNode[]> => {
    const { data, error } = await createPublicClient()
      .from("categories")
      .select("id, parent_id, name, slug, group_label, intro, seo_title, size_chart_url, sort_order");
    if (error) throw error;
    return data.map((c) => ({
      id: c.id,
      parentId: c.parent_id,
      name: c.name,
      slug: c.slug,
      groupLabel: c.group_label,
      intro: c.intro,
      seoTitle: c.seo_title,
      sizeChartUrl: c.size_chart_url,
      sortOrder: c.sort_order,
    }));
  },
  null,
);

export type SizeSet = { code: string; name: string; labels: string[] };

/** Size types and their labels in display order (SKU.md 5.4) */
export const getSizeSets = cachedQuery(
  "catalog-size-sets",
  ["categories"],
  async (): Promise<SizeSet[]> => {
    const supabase = createPublicClient();
    const [sets, labels] = await Promise.all([
      supabase.from("size_sets").select("code, name").order("code"),
      supabase.from("size_labels").select("size_set, label, sort_order").order("sort_order"),
    ]);
    if (sets.error) throw sets.error;
    if (labels.error) throw labels.error;
    return sets.data.map((s) => ({
      code: s.code,
      name: s.name,
      labels: labels.data.filter((l) => l.size_set === s.code).map((l) => l.label),
    }));
  },
  null,
);

export type FilterGroupDef = {
  id: number;
  name: string;
  slug: string;
  options: { id: number; label: string; slug: string }[];
};

/** A subcategory's own filter groups ("Style", "Origin") with their options, in order */
export const getFilterGroups = cachedQuery(
  "catalog-filter-groups",
  ["categories"],
  async (categoryId: number): Promise<FilterGroupDef[]> => {
    const { data, error } = await createPublicClient()
      .from("filter_groups")
      .select("id, name, slug, sort_order, filter_options(id, label, slug, sort_order)")
      .eq("category_id", categoryId)
      .order("sort_order")
      .order("id");
    if (error) throw error;
    return data.map((g) => ({
      id: g.id,
      name: g.name,
      slug: g.slug,
      options: [...g.filter_options]
        .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
        .map((o) => ({ id: o.id, label: o.label, slug: o.slug })),
    }));
  },
  null,
);
