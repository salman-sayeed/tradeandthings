import type { ContentPageData } from "../types";
import { MarkdownBody } from "./MarkdownBody";

/** The content template: About, Terms, Privacy, Return & Refund, Payment & Shipping, FAQ (CONTENT.md section 1). */
export function ContentPage({ page }: { page: ContentPageData }) {
  return (
    <article className="mx-auto flex w-full max-w-[720px] flex-col gap-6 px-[var(--gutter)] py-[var(--section-gap)]">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold lg:text-3xl">{page.title}</h1>
        <p className="text-sm text-text-muted">Last updated {page.updatedLabel}</p>
      </header>
      <MarkdownBody blocks={page.blocks} />
    </article>
  );
}
