import { z } from "zod";

/** One stored cart line. The browser keeps only these three fields (CART.md section 1). */
export const cartItemSchema = z.object({
  variantId: z.string().regex(/^\d+$/),
  qty: z.number().int().min(1),
  addedAt: z.number().int().nonnegative(),
});
export type CartItem = z.infer<typeof cartItemSchema>;

export const cartItemsSchema = z.array(cartItemSchema);

/** POST /api/cart body: the stored lines. Quantities are not needed for live data. */
export const cartRequestSchema = z.object({
  items: z
    .array(z.object({ variantId: z.string().regex(/^\d{1,18}$/), qty: z.number().int().min(1) }))
    .min(1)
    .max(50),
});

/** Live data for one stored line, fresh from the database (never cached). */
export type CartLineData = {
  variantId: string;
  /** false when the variant or product was deleted or hidden: the other fields are empty */
  available: boolean;
  /** Variant SKU (docs/SKU.md), for analytics events */
  sku: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  sizeLabel: string;
  unitPrice: number;
  stock: number;
};

export type CartResponse = { ok: true; lines: CartLineData[] } | { ok: false };
