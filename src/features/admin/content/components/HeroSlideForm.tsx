import { ActionForm } from "../../components/ActionForm";
import { buttonClass, inputClass, labelClass } from "../../components/classes";
import { DeleteButton } from "../../components/DeleteButton";
import { ImageUploadField } from "../../components/ImageUploadField";
import type { FormResult } from "../../components/useActionForm";
import type { UploadKind, UploadTarget } from "../../products/server/actions";
import type { HeroSlideRow } from "../server/queries";

type Action = (prev: FormResult, formData: FormData) => Promise<FormResult>;
type Props = {
  slide?: HeroSlideRow;
  save: Action;
  remove: Action;
  createUpload: (kind: UploadKind) => Promise<UploadTarget[]>;
  nextSortOrder?: number;
};

/** One hero slide, or a new one: desktop and mobile image, alt text, link, order, shown. */
export function HeroSlideForm({ slide, save, remove, createUpload, nextSortOrder = 0 }: Props) {
  return (
    <div className="flex flex-col gap-3 rounded-sm border border-border p-3">
      <ActionForm action={save} resetOnSave={!slide}>
        {slide ? <input type="hidden" name="id" value={slide.id} /> : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <ImageUploadField name="desktopImageUrl" label="Desktop image (32:15)" kind="hero-desktop" required
            defaultUrl={slide?.desktopImageUrl ?? null} createUpload={createUpload} />
          <ImageUploadField name="mobileImageUrl" label="Mobile image (4:5)" kind="hero-mobile" required
            defaultUrl={slide?.mobileImageUrl ?? null} createUpload={createUpload} />
          <label className={labelClass}>
            Alt text
            <input name="alt" required minLength={3} maxLength={150} defaultValue={slide?.alt} className={inputClass} />
          </label>
          <label className={labelClass}>
            Link (optional)
            <input name="linkUrl" maxLength={300} placeholder="/men or https://…" defaultValue={slide?.linkUrl ?? ""} className={inputClass} />
          </label>
          <label className={labelClass}>
            Sort order
            <input name="sortOrder" type="number" min={0} max={9999} required defaultValue={slide?.sortOrder ?? nextSortOrder} className={inputClass} />
          </label>
          <label className="flex min-h-11 items-center gap-2 self-end text-sm">
            <input type="checkbox" name="active" defaultChecked={slide?.active ?? true} className="size-5" />
            Shown
          </label>
        </div>
        <div><button type="submit" className={buttonClass}>{slide ? "Save slide" : "Add slide"}</button></div>
      </ActionForm>
      {slide ? <DeleteButton id={slide.id} label="Delete slide" confirm="Delete this slide?" action={remove} /> : null}
    </div>
  );
}
