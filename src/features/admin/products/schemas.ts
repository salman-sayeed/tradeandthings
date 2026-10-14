import { z } from "zod";

// Shared by the product form (client) and its server actions (docs/ADMIN.md 4.2).

export const MAX_IMAGES = 5;
export const IMAGE_BUCKET = "product-images";

const id = z.number().int().positive();
const optionalText = (max: number) => z.string().trim().max(max);

export const imageSchema = z.object({
  url400: z.url().max(500),
  url800: z.url().max(500),
  url1200: z.url().max(500),
  // Tiny WebP made at upload (SPEC section 12); a few hundred bytes.
  blurDataUrl: z.string().startsWith("data:image/").max(3000).nullable(),
});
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
    description: optionalText(5000),
    specs: z.array(z.object({ label: z.string().trim().min(1).max(60), value: z.string().trim().min(1).max(300) })).max(30),
    sizeChartUrl: z.url().max(500).nullable(),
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
  status: z.enum(["active", "removed"]).catch("active"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});
export type ListQuery = z.infer<typeof listQuerySchema>;

export type SaveResult = { error: string | null };
