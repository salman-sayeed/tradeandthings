import type { Crumb } from "./types.ts";

/** One row of the cached category tree (both levels) */
export type CategoryNode = {
  id: number;
  parentId: number | null;
  name: string;
  slug: string;
  groupLabel: string | null;
  intro: string | null;
  seoTitle: string | null;
  sizeChartUrl: string | null;
  sortOrder: number;
};

/** Subcategories under these parents get "for <Parent>" in the tab title (section 9: "Suits for Women") */
const TITLE_WITH_PARENT = new Set(["men", "women"]);

export type ResolvedCategory = {
  category: CategoryNode;
  parent: CategoryNode | null;
  /** Subcategories of a main category, in navbar order ([] for a subcategory) */
  children: CategoryNode[];
  path: string;
};

const byOrder = (a: CategoryNode, b: CategoryNode) => a.sortOrder - b.sortOrder || a.id - b.id;

export function topCategories(tree: CategoryNode[]): CategoryNode[] {
  return tree.filter((c) => c.parentId === null).sort(byOrder);
}

export function childrenOf(tree: CategoryNode[], parentId: number): CategoryNode[] {
  return tree.filter((c) => c.parentId === parentId).sort(byOrder);
}

/** "/men" or "/men/polo-tshirt" -> the category, or null (404) */
export function resolveCategory(tree: CategoryNode[], slug: string, subSlug?: string): ResolvedCategory | null {
  const top = tree.find((c) => c.parentId === null && c.slug === slug);
  if (!top) return null;
  if (subSlug === undefined) return { category: top, parent: null, children: childrenOf(tree, top.id), path: top.slug };
  const sub = tree.find((c) => c.parentId === top.id && c.slug === subSlug);
  if (!sub) return null;
  return { category: sub, parent: top, children: [], path: `${top.slug}/${sub.slug}` };
}

/** Every category id a listing searches: the category itself and its subcategories */
export function scopeIds(resolved: ResolvedCategory): number[] {
  return [resolved.category.id, ...resolved.children.map((c) => c.id)];
}

export function categoryHref(category: CategoryNode, parent: CategoryNode | null): string {
  return parent ? `/${parent.slug}/${category.slug}` : `/${category.slug}`;
}

export function categoryCrumbs({ category, parent }: Pick<ResolvedCategory, "category" | "parent">, linkLast = false): Crumb[] {
  const crumbs: Crumb[] = [{ name: "Home", href: "/" }];
  if (parent) crumbs.push({ name: parent.name, href: categoryHref(parent, null) });
  crumbs.push({ name: category.name, href: linkLast ? categoryHref(category, parent) : null });
  return crumbs;
}

/** Tab title without the site name (the root layout adds " | Trade & Things") */
export function categoryTitle({ category, parent }: Pick<ResolvedCategory, "category" | "parent">): string {
  if (category.seoTitle) return category.seoTitle;
  if (parent && TITLE_WITH_PARENT.has(parent.slug)) return `${category.name} for ${parent.name}`;
  return category.name;
}
