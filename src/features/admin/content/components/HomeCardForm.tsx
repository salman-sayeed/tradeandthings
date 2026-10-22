import { ActionForm } from "../../components/ActionForm";
import { inputClass, labelClass, primaryButtonClass } from "../../components/classes";
import { ImageUploadField } from "../../components/ImageUploadField";
import type { FormResult } from "../../components/useActionForm";
import type { UploadKind, UploadTarget } from "../../products/server/actions";
import type { HomeCardRow } from "../server/queries";

type Action = (prev: FormResult, formData: FormData) => Promise<FormResult>;
type Props = {
  card?: HomeCardRow;
  categories: { id: number; label: string }[];
  save: Action;
  createUpload: (kind: UploadKind) => Promise<UploadTarget[]>;
  nextSortOrder?: number;
  /** The list URL: the side panel closes after saving */
  afterSave: string;
};

/** One "Shop by Category" card, or a new one (LANDING.md section 3). */
export function HomeCardForm({ card, categories, save, createUpload, nextSortOrder = 0, afterSave }: Props) {
  return (
    <ActionForm action={save} resetOnSave={!card} afterSave={afterSave}>
      {card ? <input type="hidden" name="id" value={card.id} /> : null}
      <div className="grid gap-4">
        <ImageUploadField name="imageUrl" label="Image (1:1)" kind="card" required defaultUrl={card?.imageUrl ?? null} createUpload={createUpload} />
        <label className={labelClass}>
          Label
          <input name="label" required minLength={2} maxLength={40} defaultValue={card?.label} className={inputClass} />
        </label>
        <label className={labelClass}>
          Opens category
          <select name="categoryId" required defaultValue={card?.categoryId ?? ""} className={inputClass}>
            <option value="" disabled>Choose…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </label>
        <input type="hidden" name="sortOrder" value={card?.sortOrder ?? nextSortOrder} />
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" name="active" defaultChecked={card?.active ?? true} className="size-5" />
          Show on home
        </label>
      </div>
      <div><button type="submit" className={primaryButtonClass}>{card ? "Save card" : "Add card"}</button></div>
    </ActionForm>
  );
}
