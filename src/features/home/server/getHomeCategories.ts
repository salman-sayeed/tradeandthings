import "server-only";
import { cachedQuery } from "@/lib/cached-query";
import { createPublicClient } from "@/lib/supabase/public";
import type { HomeCategoryCard } from "../types";

/** "Shop by Category" cards chosen by admins, in order, each linking to its (sub)category page. */
export const getHomeCategories = cachedQuery(
  "home-categories",
  ["categories"],
  async (): Promise<HomeCategoryCard[]> => {
    const supabase = createPublicClient();
    const cards = await supabase
      .from("home_category_cards")
      .select("id, label, image_url, categories(slug, parent_id)")
      .order("sort_order")
      .order("id");
    if (cards.error) throw cards.error;

    const parentIds = [...new Set(cards.data.map((c) => c.categories?.parent_id).filter((id): id is number => id != null))];
    const parents = parentIds.length
      ? await supabase.from("categories").select("id, slug").in("id", parentIds)
      : { data: [], error: null };
    if (parents.error) throw parents.error;

    return cards.data.flatMap((card) => {
      const category = card.categories;
      if (!category) return []; // category hidden or inactive
      const parentSlug = category.parent_id ? parents.data.find((p) => p.id === category.parent_id)?.slug : null;
      if (category.parent_id && !parentSlug) return [];
      return [{
        id: String(card.id),
        label: card.label,
        imageSrc: card.image_url,
        href: parentSlug ? `/${parentSlug}/${category.slug}` : `/${category.slug}`,
      }];
    });
  },
  [],
);
