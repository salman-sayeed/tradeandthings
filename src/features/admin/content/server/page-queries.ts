import "server-only";
import { CONTENT_PAGES, type ContentSlug } from "@/config/content-pages";
import { createSessionClient } from "@/lib/supabase/server";

// Reads for /admin/content (docs/layouts/CONTENT.md). Admin RLS returns unpublished rows too.
// Callers have already run requireStaff().

export type ContentPageRow = {
  slug: ContentSlug;
  label: string;
  /** null until the first save */
  page: { title: string; body: string; published: boolean; updatedAt: string } | null;
};

/** Every known page in menu order, with its saved text if any. */
export async function getContentPages(): Promise<ContentPageRow[]> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.from("content_pages").select("slug, title, body, published, updated_at");
  if (error) throw new Error(`getContentPages: ${error.message}`);
  return CONTENT_PAGES.map(({ slug, label }) => {
    const row = data.find((r) => r.slug === slug);
    return {
      slug,
      label,
      page: row ? { title: row.title, body: row.body, published: row.published, updatedAt: row.updated_at } : null,
    };
  });
}
