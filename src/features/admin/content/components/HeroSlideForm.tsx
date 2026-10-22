import { ActionForm } from "../../components/ActionForm";
import { inputClass, labelClass, primaryButtonClass } from "../../components/classes";
import { ImageUploadField } from "../../components/ImageUploadField";
import type { FormResult } from "../../components/useActionForm";
import type { UploadKind, UploadTarget } from "../../products/server/actions";
import type { HeroSlideRow } from "../server/queries";

type Action = (prev: FormResult, formData: FormData) => Promise<FormResult>;
type Props = {
  slide?: HeroSlideRow;
  save: Action;
  createUpload: (kind: UploadKind) => Promise<UploadTarget[]>;
  nextSortOrder?: number;
  /** The list URL: the side panel closes after saving */
  afterSave: string;
};

/** One hero slide, or a new one: desktop and mobile image, alt text, link, order, shown. */
export function HeroSlideForm({ slide, save, createUpload, nextSortOrder = 0, afterSave }: Props) {
  return (
    <ActionForm action={save} resetOnSave={!slide} afterSave={afterSave}>
      {slide ? <input type="hidden" name="id" value={slide.id} /> : null}
      <div className="grid gap-4">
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
        <input type="hidden" name="sortOrder" value={slide?.sortOrder ?? nextSortOrder} />
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" name="active" defaultChecked={slide?.active ?? true} className="size-5" />
          Shown
        </label>
      </div>
      <div><button type="submit" className={primaryButtonClass}>{slide ? "Save slide" : "Add slide"}</button></div>
    </ActionForm>
  );
}
