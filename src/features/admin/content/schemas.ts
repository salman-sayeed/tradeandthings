import { z } from "zod";
import { CONTENT_SLUGS } from "@/config/content-pages";
import { checkbox, formId, requiredInt, sortOrder } from "../form-fields";
import { sameUpload } from "../products/image-url";
import { ownImageUrl } from "../products/schemas";

// Home page content (docs/ADMIN.md 4.9, LANDING.md sections 2, 3 and 5). Images must be
// uploaded through the admin (our own bucket); the database also checks the link format.

const emptyToNull = (v: unknown) => (v === "" ? null : v);

export const HERO_INTERVAL = { min: 3, max: 10 } as const;
/** Same values as the shop's NAVBAR_TEXT_OPTIONS (admin code imports no shop feature); the database checks them too. */
export const NAVBAR_TEXT_OPTIONS = ["dark", "light"] as const;
export type NavbarText = (typeof NAVBAR_TEXT_OPTIONS)[number];

export const heroSettingsSchema = z.object({
  autoplay: checkbox,
  intervalSeconds: requiredInt(HERO_INTERVAL.min, HERO_INTERVAL.max),
  navbarText: z.enum(NAVBAR_TEXT_OPTIONS, { error: "Choose dark or light navbar text." }),
});

const focal = requiredInt(0, 100);
/** The smaller srcset width; empty on slides uploaded before Oct 24 */
const smallHeroUrl = (file: "hero-desktop-1280" | "hero-mobile-720") => z.preprocess(emptyToNull, ownImageUrl(file).nullable());
const SAME_UPLOAD = { error: "Upload the image again: its two sizes do not match." };

export const heroSlideSchema = z.object({
  id: formId.optional(),
  desktopImageUrl: ownImageUrl("hero-desktop"),
  desktopImageUrl1280: smallHeroUrl("hero-desktop-1280"),
  mobileImageUrl: ownImageUrl("hero-mobile"),
  mobileImageUrl720: smallHeroUrl("hero-mobile-720"),
  // Focal point, percent of width and height (LANDING.md section 2)
  desktopFocalX: focal,
  desktopFocalY: focal,
  mobileFocalX: focal,
  mobileFocalY: focal,
  alt: z.string().trim().min(3, "Describe the image (alt text)").max(150),
  linkUrl: z.preprocess(
    emptyToNull,
    z.string().trim().max(300).regex(/^(\/|https:\/\/)/, "Link: a shop path starting with / or an https:// address").nullable(),
  ),
  sortOrder,
  active: checkbox,
})
  // Both widths of one image come from one upload
  .refine((s) => !s.desktopImageUrl1280 || sameUpload(s.desktopImageUrl, s.desktopImageUrl1280), SAME_UPLOAD)
  .refine((s) => !s.mobileImageUrl720 || sameUpload(s.mobileImageUrl, s.mobileImageUrl720), SAME_UPLOAD);

export const homeCardSchema = z.object({
  id: formId.optional(),
  label: z.string().trim().min(2, "Label: at least 2 characters").max(40),
  imageUrl: ownImageUrl("card"),
  categoryId: formId,
  sortOrder,
  active: checkbox,
});

export const brandSchema = z.object({
  id: formId.optional(),
  name: z.string().trim().min(1, "Enter the brand name").max(60),
  logoUrl: z.preprocess(emptyToNull, ownImageUrl("logo").nullable()),
  sortOrder,
  active: checkbox,
});

export const deleteSchema = z.object({ id: formId });

// Content pages (docs/layouts/CONTENT.md). Saved by slug: the first save creates the row.
export const contentPageSchema = z.object({
  slug: z.enum(CONTENT_SLUGS, { error: "Unknown page." }),
  title: z.string().trim().min(2, "Title: at least 2 characters").max(80, "Title: at most 80 characters"),
  body: z.string().trim().min(1, "Write the page text").max(50000, "Text: at most 50,000 characters"),
  published: checkbox,
});
