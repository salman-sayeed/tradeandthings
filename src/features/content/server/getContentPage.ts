import "server-only";
import type { ContentSlug } from "@/config/content-pages";
import { cachedQuery } from "@/lib/cached-query";
import { createPublicClient } from "@/lib/supabase/public";

export type ContentRow = { slug: string; title: string; body: string; updatedAt: string };
export type ContentResult = { found: false } | { found: true; page: ContentRow };

/**
 * One published content page, cached under `content`. RLS hides unpublished rows, which then
 * 404. Null when the database could not be read (the route throws, so ISR keeps the last page).
 */
export const getContentPage = cachedQuery(
  "content-page",
  ["content"],
  async (slug: ContentSlug): Promise<ContentResult> => {
    const { data, error } = await createPublicClient()
      .from("content_pages")
      .select("slug, title, body, updated_at")
      .eq("slug", slug)
      .maybeSingle();
    if (error) throw error;
    if (!data) return { found: false };
    return { found: true, page: { slug: data.slug, title: data.title, body: data.body, updatedAt: data.updated_at } };
  },
  null,
);

/** Published pages for the sitemap: slug and last change. Empty when the read fails. */
export const getPublishedContentPages = cachedQuery(
  "content-pages-published",
  ["content"],
  async (): Promise<{ slug: string; updatedAt: string }[]> => {
    const { data, error } = await createPublicClient().from("content_pages").select("slug, updated_at");
    if (error) throw error;
    return data.map((r) => ({ slug: r.slug, updatedAt: r.updated_at }));
  },
  [],
);
