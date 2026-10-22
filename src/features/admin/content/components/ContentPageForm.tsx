import { formatDateTime } from "@/lib/format-date";
import { ActionForm } from "../../components/ActionForm";
import { inputClass, labelClass, primaryButtonClass } from "../../components/classes";
import type { FormResult } from "../../components/useActionForm";
import type { ContentPageRow } from "../server/page-queries";

type Props = { row: ContentPageRow; save: (prev: FormResult, formData: FormData) => Promise<FormResult> };

/** One content page: title, Markdown text, published switch (docs/layouts/CONTENT.md). */
export function ContentPageForm({ row, save }: Props) {
  const { slug, label, page } = row;
  return (
    <section className="flex flex-col gap-3 rounded-sm border border-border p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">{label}</h2>
        <p className="text-sm text-text-muted">
          <a href={`/${slug}`} target="_blank" rel="noopener noreferrer" className="text-accent-text underline">/{slug}</a>
          {" · "}
          {page ? `${page.published ? "Published" : "Draft"}, saved ${formatDateTime(page.updatedAt)}` : "Not written yet (404 on the shop)"}
        </p>
      </div>
      <ActionForm action={save}>
        <input type="hidden" name="slug" value={slug} />
        <label className={labelClass}>
          Title (the page heading)
          <input name="title" required minLength={2} maxLength={80} defaultValue={page?.title ?? label} className={inputClass} />
        </label>
        <label className={labelClass}>
          Text
          <textarea name="body" required maxLength={50000} rows={14} defaultValue={page?.body ?? ""} className={`${inputClass} font-mono text-sm`} />
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" name="published" defaultChecked={page?.published ?? false} className="size-5" />
          Published (shown on the shop)
        </label>
        <div><button type="submit" className={primaryButtonClass}>Save {label}</button></div>
      </ActionForm>
    </section>
  );
}
