import "server-only";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageOpenGraph } from "@/lib/seo";
import { topCategories, childrenOf } from "../category-scope";
import { getListing } from "./getListing";
import { getCategoryTree } from "./lookups";

/** Route helpers for the category pages, so each page.tsx stays a few lines. */

export async function categoryStaticParams(): Promise<{ category: string; sub?: string }[]> {
  const tree = (await getCategoryTree()) ?? [];
  return topCategories(tree).flatMap((top) => [
    { category: top.slug },
    ...childrenOf(tree, top.id).map((c) => ({ category: top.slug, sub: c.slug })),
  ]);
}

/** The listing or a 404. A failed database read throws, so ISR keeps serving the last good page. */
export async function loadListing(path: string | null) {
  const page = await getListing(path);
  if (!page) throw new Error(`listing ${path ?? "search"} unavailable`);
  if (!page.found) notFound();
  return page;
}

export async function listingMetadata(path: string): Promise<Metadata> {
  const page = await getListing(path);
  if (!page?.found) return {};
  return {
    title: page.title,
    description: page.intro ?? undefined,
    // Every filtered version points to the base path (section 9)
    alternates: { canonical: page.path },
    openGraph: pageOpenGraph({ title: page.title, description: page.intro ?? undefined, url: page.path }),
  };
}
