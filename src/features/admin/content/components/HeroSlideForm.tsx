import { FOCAL_CENTRE } from "@/lib/focal-point";
import { ActionForm } from "../../components/ActionForm";
import { inputClass, labelClass, primaryButtonClass } from "../../components/classes";
import type { FormResult } from "../../components/useActionForm";
import type { UploadKind, UploadTarget } from "../../products/server/actions";
import type { HeroSlideRow } from "../server/queries";
import { HeroImageField } from "./HeroImageField";

type Action = (prev: FormResult, formData: FormData) => Promise<FormResult>;
type Props = {
  slide?: HeroSlideRow;
  save: Action;
  createUpload: (kind: UploadKind) => Promise<UploadTarget[]>;
  nextSortOrder?: number;
  /** The list URL: the side panel closes after saving */
  afterSave: string;
};

/** One hero slide, or a new one: desktop and mobile image with focal points, alt text, link, order, shown. */
export function HeroSlideForm({ slide, save, createUpload, nextSortOrder = 0, afterSave }: Props) {
  return (
    <ActionForm action={save} resetOnSave={!slide} afterSave={afterSave}>
      {slide ? <input type="hidden" name="id" value={slide.id} /> : null}
      <div className="grid gap-4">
        <HeroImageField kind="hero-desktop" label="Desktop image (768 px and wider)"
          names={{ url: "desktopImageUrl", smallUrl: "desktopImageUrl1280", x: "desktopFocalX", y: "desktopFocalY" }}
          defaultUrl={slide?.desktopImageUrl ?? null} defaultSmallUrl={slide?.desktopImageUrl1280 ?? null}
          defaultFocal={slide?.desktopFocal ?? FOCAL_CENTRE} createUpload={createUpload} />
        <HeroImageField kind="hero-mobile" label="Mobile image (phones)"
          names={{ url: "mobileImageUrl", smallUrl: "mobileImageUrl720", x: "mobileFocalX", y: "mobileFocalY" }}
          defaultUrl={slide?.mobileImageUrl ?? null} defaultSmallUrl={slide?.mobileImageUrl720 ?? null}
          defaultFocal={slide?.mobileFocal ?? FOCAL_CENTRE} createUpload={createUpload} />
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
