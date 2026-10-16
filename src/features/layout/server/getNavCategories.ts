import "server-only";
import { cachedQuery } from "@/lib/cached-query";
import { createPublicClient } from "@/lib/supabase/public";
import type { NavCategory } from "../types";

/** Dropdown extras that point to Footwear from Men and Women (NAVBAR.md section 3, assumption 4). */
const FOOTWEAR_LINKS: Record<string, string> = { men: "Men's Footwear", women: "Women's Footwear" };

/**
 * Two-level category tree in navbar order, cached under the `categories` tag. On a failed
 * query the last cached tree is served; with none, an empty list (navbar shows Home only).
 */
export const getNavCategories = cachedQuery(
  "nav-categories",
  ["categories"],
  async (): Promise<NavCategory[]> => {
    const { data, error } = await createPublicClient()
      .from("categories")
      .select("id, parent_id, name, slug, group_label, sort_order")
      .order("sort_order")
      .order("id");
    if (error) throw error;

    const top = data.filter((c) => c.parent_id === null);
    const hasFootwear = top.some((c) => c.slug === "footwear");
    return top.map((parent) => ({
      name: parent.name,
      slug: parent.slug,
      href: `/${parent.slug}`,
      children: data
        .filter((c) => c.parent_id === parent.id)
        .map((c) => ({ name: c.name, href: `/${parent.slug}/${c.slug}`, groupLabel: c.group_label })),
      extraLinks:
        hasFootwear && FOOTWEAR_LINKS[parent.slug]
          ? [{ name: FOOTWEAR_LINKS[parent.slug]!, href: "/footwear" }]
          : [],
    }));
  },
  [],
);
