import { ActionForm } from "../../components/ActionForm";
import { buttonClass, inputClass, labelClass } from "../../components/classes";
import { DeleteButton } from "../../components/DeleteButton";
import { ImageUploadField } from "../../components/ImageUploadField";
import type { FormResult } from "../../components/useActionForm";
import type { UploadKind, UploadTarget } from "../../products/server/actions";
import type { HomeCardRow } from "../server/queries";

type Action = (prev: FormResult, formData: FormData) => Promise<FormResult>;
type Props = {
  card?: HomeCardRow;
  categories: { id: number; label: string }[];
  save: Action;
  remove: Action;
  createUpload: (kind: UploadKind) => Promise<UploadTarget[]>;
  nextSortOrder?: number;
};

/** One "Shop by Category" card, or a new one (LANDING.md section 3). */
export function HomeCardForm({ card, categories, save, remove, createUpload, nextSortOrder = 0 }: Props) {
  return (
    <div className="flex flex-col gap-3 rounded-sm border border-border p-3">
      <ActionForm action={save} resetOnSave={!card}>
        {card ? <input type="hidden" name="id" value={card.id} /> : null}
        <div className="grid gap-3 sm:grid-cols-2">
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
          <label className={labelClass}>
            Sort order
            <input name="sortOrder" type="number" min={0} max={9999} required defaultValue={card?.sortOrder ?? nextSortOrder} className={inputClass} />
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" name="active" defaultChecked={card?.active ?? true} className="size-5" />
            Show on home
          </label>
        </div>
        <div><button type="submit" className={buttonClass}>{card ? "Save card" : "Add card"}</button></div>
      </ActionForm>
      {card ? <DeleteButton id={card.id} label="Delete card" confirm={`Delete the ${card.label} card?`} action={remove} /> : null}
    </div>
  );
}
