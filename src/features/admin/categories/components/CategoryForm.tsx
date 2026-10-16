import { ActionForm } from "../../components/ActionForm";
import { inputClass, labelClass, primaryButtonClass } from "../../components/classes";
import { ImageUploadField } from "../../components/ImageUploadField";
import type { FormResult } from "../../components/useActionForm";
import type { UploadKind, UploadTarget } from "../../products/server/actions";
import type { CategoryDetail } from "../server/queries";

type Props = {
  category: CategoryDetail;
  action: (prev: FormResult, formData: FormData) => Promise<FormResult>;
  createUpload: (kind: UploadKind) => Promise<UploadTarget[]>;
};

/** Name, slug, code, order, group label, intro, SEO title, size chart, shown or hidden. */
export function CategoryForm({ category: c, action, createUpload }: Props) {
  return (
    <ActionForm action={action} className="flex max-w-2xl flex-col gap-4">
      <input type="hidden" name="id" value={c.id} />
      <p className="text-sm text-text-muted">
        {c.parentName ? `Subcategory of ${c.parentName}. ` : "Top-level category. "}
        Shop address: /{c.parentSlug ? `${c.parentSlug}/` : ""}{c.slug}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>
          Name
          <input name="name" required minLength={2} maxLength={60} defaultValue={c.name} className={inputClass} />
        </label>
        <label className={labelClass}>
          Slug
          <input name="slug" required maxLength={60} pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={c.slug} className={inputClass} />
        </label>
        <label className={labelClass}>
          SKU code
          {c.codeLocked ? (
            <input value={c.code} readOnly aria-describedby="code-locked" className={`${inputClass} bg-bg-subtle font-mono`} />
          ) : (
            <input name="code" required minLength={c.parentId ? 3 : 2} maxLength={c.parentId ? 3 : 2} defaultValue={c.code}
              pattern={c.parentId ? "[A-Za-z]{3}" : "[A-Za-z]{2}"} className={`${inputClass} font-mono uppercase`} />
          )}
          {c.codeLocked ? <span id="code-locked" className="text-xs text-text-muted">Locked: products use this code.</span> : null}
        </label>
        <label className={labelClass}>
          Sort order
          <input name="sortOrder" type="number" min={0} max={9999} required defaultValue={c.sortOrder} className={inputClass} />
        </label>
        <label className={labelClass}>
          Group label (optional)
          <input name="groupLabel" maxLength={40} defaultValue={c.groupLabel ?? ""} className={inputClass} />
        </label>
        <label className={labelClass}>
          SEO title (optional)
          <input name="seoTitle" maxLength={70} defaultValue={c.seoTitle} className={inputClass} />
        </label>
      </div>
      <label className={labelClass}>
        Intro text (optional, up to 240 characters)
        <textarea name="intro" maxLength={240} rows={3} defaultValue={c.intro} className={inputClass} />
      </label>
      <ImageUploadField name="sizeChartUrl" label="Size chart" kind="size-chart" defaultUrl={c.sizeChartUrl} createUpload={createUpload} />
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" name="active" defaultChecked={c.active} className="size-5" />
        Shown in the shop
      </label>
      <div><button type="submit" className={primaryButtonClass}>Save category</button></div>
    </ActionForm>
  );
}
