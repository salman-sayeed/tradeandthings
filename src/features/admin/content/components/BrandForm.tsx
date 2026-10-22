import { ActionForm } from "../../components/ActionForm";
import { inputClass, labelClass, primaryButtonClass } from "../../components/classes";
import { ImageUploadField } from "../../components/ImageUploadField";
import type { FormResult } from "../../components/useActionForm";
import type { UploadKind, UploadTarget } from "../../products/server/actions";
import type { BrandRow } from "../server/queries";

type Action = (prev: FormResult, formData: FormData) => Promise<FormResult>;
type Props = {
  brand?: BrandRow;
  save: Action;
  createUpload: (kind: UploadKind) => Promise<UploadTarget[]>;
  nextSortOrder?: number;
  /** The list URL: the side panel closes after saving */
  afterSave: string;
};

/** One brand, or a new one (LANDING.md section 5). Only brands with a logo show on the home page. */
export function BrandForm({ brand, save, createUpload, nextSortOrder = 0, afterSave }: Props) {
  return (
    <ActionForm action={save} resetOnSave={!brand} afterSave={afterSave}>
      {brand ? <input type="hidden" name="id" value={brand.id} /> : null}
      <div className="grid gap-4">
        <ImageUploadField name="logoUrl" label="Logo" kind="logo" defaultUrl={brand?.logoUrl ?? null} createUpload={createUpload} />
        <label className={labelClass}>
          Name
          <input name="name" required maxLength={60} defaultValue={brand?.name} className={inputClass} />
        </label>
        <input type="hidden" name="sortOrder" value={brand?.sortOrder ?? nextSortOrder} />
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" name="active" defaultChecked={brand?.active ?? true} className="size-5" />
          Active
        </label>
      </div>
      <div><button type="submit" className={primaryButtonClass}>{brand ? "Save brand" : "Add brand"}</button></div>
    </ActionForm>
  );
}
