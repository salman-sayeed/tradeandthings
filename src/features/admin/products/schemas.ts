import { z } from "zod";
import { publicEnv } from "@/lib/env";
import { imageUrlPrefix, isOwnImageUrl, sameUpload, type ImageFile } from "./image-url";

// Shared by the product form (client) and its server actions (docs/ADMIN.md 4.2).

export const MAX_IMAGES = 5;
export { IMAGE_BUCKET } from "./image-url";

const id = z.number().int().positive();
const optionalText = (max: number) => z.string().trim().max(max);

export const IMAGE_URL_PREFIX = imageUrlPrefix(publicEnv.NEXT_PUBLIC_SUPABASE_URL);
const UPLOAD_ONLY = "Images must be uploaded with this form.";

/** A file in our own bucket only, never another host (admin_save_product checks this too). */
export const ownImageUrl = (file: ImageFile) =>
  z.url().max(500).refine((url) => isOwnImageUrl(url, IMAGE_URL_PREFIX, file), UPLOAD_ONLY);

export const imageSchema = z
  .object({
    url400: ownImageUrl("400"),
    url800: ownImageUrl("800"),
    url1200: ownImageUrl("1200"),
    // Tiny WebP made at upload (SPEC section 12); a few hundred bytes.
    blurDataUrl: z.string().startsWith("data:image/").max(3000).nullable(),
  })
  .refine((i) => sameUpload(i.url400, i.url800, i.url1200), UPLOAD_ONLY);
export type ProductImage = z.infer<typeof imageSchema>;

export const sizeSchema = z.object({
  label: z.string().regex(/^[A-Z0-9]{1,4}$/),
  active: z.boolean(),
  // Only used for sizes the product does not have yet; existing stock changes on the stock screen.
  openingStock: z.number().int().min(0).max(100_000),
});
export type SizeInput = z.infer<typeof sizeSchema>;

export const productInputSchema = z
  .object({
    id: id.optional(),
    categoryId: id,
    colourCode: z.string().regex(/^[A-Z]{3}$/),
    sizeSet: z.string().regex(/^[A-Z]{2,10}$/),
    styleNumber: z.number().int().min(101).nullable(), // null = new style
    brandId: id.nullable(),
    name: z.string().trim().min(2, "Name is too short").max(120),
    price: z.number().int().positive("Enter a price"),
    oldPrice: z.number().int().positive().nullable(),
    /** Shown with an "Upcoming" badge and never orderable (SPEC section 7) */
    upcoming: z.boolean(),
    /** Upcoming only: false shows "Price coming soon" instead of the price */
    showPrice: z.boolean(),
    description: optionalText(5000),
    specs: z.array(z.object({ label: z.string().trim().min(1).max(60), value: z.string().trim().min(1).max(300) })).max(30),
    sizeChartUrl: ownImageUrl("full").nullable(),
    seoTitle: optionalText(70),
    seoDescription: optionalText(300),
    filterOptionIds: z.array(id).max(50),
    images: z.array(imageSchema).min(1, "Add at least one image").max(MAX_IMAGES),
    sizes: z.array(sizeSchema).min(1).max(30),
    consignmentId: id.nullable(),
    newConsignment: z.object({ number: z.string().trim().max(40), originId: id.nullable() }),
  })
  .refine((p) => p.oldPrice === null || p.oldPrice > p.price, {
    path: ["oldPrice"],
    message: "Old price must be higher than the price",
  })
  .refine((p) => p.sizes.some((s) => s.active), { path: ["sizes"], message: "Choose at least one size" })
  .refine(
    (p) => !p.sizes.some((s) => s.openingStock > 0) || p.consignmentId !== null || p.newConsignment.number !== "",
    { path: ["consignmentId"], message: "Opening stock needs a consignment" },
  );
export type ProductInput = z.infer<typeof productInputSchema>;

export const listQuerySchema = z.object({
  q: z.string().trim().max(60).catch(""),
  category: z.coerce.number().int().positive().optional().catch(undefined),
  status: z.enum(["active", "removed", "all"]).catch("active"),
  stock: z.enum(["", "out", "low", "upcoming"]).catch(""),
  sort: z.enum(["newest", "name", "price", "price-desc"]).catch("newest"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});

/** Bulk Remove or Restore from the list (ADMIN-UI.md 3.5): one page, at most 25 ids. */
export const bulkProductsSchema = z.object({
  ids: z.array(z.coerce.number().int().positive()).min(1, "Select products first.").max(25),
  op: z.enum(["remove", "restore"]),
});
export type ListQuery = z.infer<typeof listQuerySchema>;

export type SaveResult = { error: string | null };
