import "server-only";
import { childrenOf, resolveCategory, scopeIds, topCategories, type CategoryNode, type ResolvedCategory } from "../category-scope";
import { getCategoryTree, getFilterGroups, type FilterGroupDef } from "./lookups";
import type { SearchScope } from "./searchProducts";

export type ResolvedScope = {
  scope: SearchScope;
  /** null on the search page */
  resolved: ResolvedCategory | null;
  tree: CategoryNode[];
  groups: FilterGroupDef[];
};

/**
 * "men" | "men/polo-tshirt" | null (whole shop) -> what may be searched. Returns null for an
 * unknown category (404) and throws when the tree cannot be read (callers keep the old page).
 */
export async function resolveScope(path: string | null): Promise<ResolvedScope | null> {
  const tree = await getCategoryTree();
  if (!tree) throw new Error("category tree unavailable");

  if (path === null) {
    const subIds = new Map(topCategories(tree).map((top) => [top.slug, [top.id, ...childrenOf(tree, top.id).map((c) => c.id)]]));
    return { scope: { categoryIds: null, subIds, groups: new Map() }, resolved: null, tree, groups: [] };
  }

  const [slug, subSlug] = path.split("/") as [string, string | undefined];
  const resolved = resolveCategory(tree, slug, subSlug);
  if (!resolved) return null;

  // Own filter groups belong to subcategory pages only (section 4.4)
  const groups = resolved.parent ? await getFilterGroups(resolved.category.id) : [];
  if (!groups) throw new Error("filter groups unavailable");

  return {
    scope: {
      categoryIds: scopeIds(resolved),
      subIds: new Map(resolved.children.map((c) => [c.slug, [c.id]])),
      groups: new Map(groups.map((g) => [g.slug, new Map(g.options.map((o) => [o.slug, o.id]))])),
    },
    resolved,
    tree,
    groups,
  };
}
