import "server-only";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ContentSlug } from "@/config/content-pages";
import { siteConfig } from "@/config/site";
import { formatDate } from "@/lib/format-date";
import { pageOpenGraph } from "@/lib/seo";
import { firstParagraphText, parseMarkdown } from "../markdown";
import type { ContentPageData } from "../types";
import { getContentPage } from "./getContentPage";

/** Route helpers for the six content pages, so each page.tsx stays a few lines (CONTENT.md). */

const META_DESCRIPTION_MAX = 155;

/** The page, or a 404 when it has no published row (CLAUDE.md rule 10). */
export async function loadContentPage(slug: ContentSlug): Promise<ContentPageData> {
  const result = await getContentPage(slug);
  if (!result) throw new Error(`content page ${slug} unavailable`);
  if (!result.found) notFound();
  const { page } = result;
  return { slug, title: page.title, blocks: parseMarkdown(page.body), updatedLabel: formatDate(page.updatedAt) };
}

export async function contentMetadata(slug: ContentSlug): Promise<Metadata> {
  const result = await getContentPage(slug);
  if (!result?.found) return {};
  const { title, body } = result.page;
  const description = firstParagraphText(parseMarkdown(body), META_DESCRIPTION_MAX) ?? `${title} at ${siteConfig.name}.`;
  return {
    title,
    description,
    alternates: { canonical: `/${slug}` },
    openGraph: pageOpenGraph({ title, description, url: `/${slug}` }),
  };
}
