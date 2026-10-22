import { ActionForm } from "../../components/ActionForm";
import { cardClass, inputClass, labelClass } from "../../components/classes";
import type { FormResult } from "../../components/useActionForm";
import type { ContentPageRow } from "../server/page-queries";

type Props = { row: ContentPageRow; save: (prev: FormResult, formData: FormData) => Promise<FormResult>; help: React.ReactNode };

/** One content page on its own edit page: title, Markdown text, Published in the Save bar (docs/layouts/CONTENT.md). */
export function ContentPageForm({ row, save, help }: Props) {
  const { slug, label, page } = row;
  return (
    <ActionForm action={save} saveBar={{ label: `Save ${label}` }} className="flex max-w-[var(--admin-form-max)] flex-col gap-4">
      <input type="hidden" name="slug" value={slug} />
      <div className={`${cardClass} flex flex-col gap-4 p-4 md:p-5`}>
        <label className={labelClass}>
          Title (the page heading)
          <input name="title" required minLength={2} maxLength={80} defaultValue={page?.title ?? label} className={inputClass} />
        </label>
        <label className={labelClass}>
          Text (Markdown)
          <textarea name="body" required maxLength={50000} rows={20} defaultValue={page?.body ?? ""} className={`${inputClass} font-mono text-sm`} />
        </label>
        <details className="rounded-md bg-bg-subtle px-3 text-sm">
          <summary className="min-h-10 content-center font-medium">Formatting help</summary>
          <div className="pb-3 text-text-muted">{help}</div>
        </details>
        <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="published" defaultChecked={page?.published ?? false} className="size-5 accent-[var(--color-accent-text)]" />
          Published (shown on the shop; unpublished pages are &quot;page not found&quot;)
        </label>
      </div>
    </ActionForm>
  );
}
