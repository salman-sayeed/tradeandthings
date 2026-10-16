import { ActionForm } from "../../components/ActionForm";
import { buttonClass, inputClass, labelClass } from "../../components/classes";
import { DeleteButton } from "../../components/DeleteButton";
import { ImageUploadField } from "../../components/ImageUploadField";
import type { FormResult } from "../../components/useActionForm";
import type { UploadKind, UploadTarget } from "../../products/server/actions";
import type { BrandRow } from "../server/queries";

type Action = (prev: FormResult, formData: FormData) => Promise<FormResult>;
type Props = {
  brand?: BrandRow;
  save: Action;
  remove: Action;
  createUpload: (kind: UploadKind) => Promise<UploadTarget[]>;
  nextSortOrder?: number;
};

/** One brand, or a new one (LANDING.md section 5). Only brands with a logo show on the home page. */
export function BrandForm({ brand, save, remove, createUpload, nextSortOrder = 0 }: Props) {
  return (
    <div className="flex flex-col gap-3 rounded-sm border border-border p-3">
      <ActionForm action={save} resetOnSave={!brand}>
        {brand ? <input type="hidden" name="id" value={brand.id} /> : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <ImageUploadField name="logoUrl" label="Logo" kind="logo" defaultUrl={brand?.logoUrl ?? null} createUpload={createUpload} />
          <label className={labelClass}>
            Name
            <input name="name" required maxLength={60} defaultValue={brand?.name} className={inputClass} />
          </label>
          <label className={labelClass}>
            Sort order
            <input name="sortOrder" type="number" min={0} max={9999} required defaultValue={brand?.sortOrder ?? nextSortOrder} className={inputClass} />
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" name="active" defaultChecked={brand?.active ?? true} className="size-5" />
            Active
          </label>
        </div>
        <div><button type="submit" className={buttonClass}>{brand ? "Save brand" : "Add brand"}</button></div>
      </ActionForm>
      {brand ? <DeleteButton id={brand.id} label="Delete brand" confirm={`Delete ${brand.name}?`} action={remove} /> : null}
    </div>
  );
}
