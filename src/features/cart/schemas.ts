import { z } from "zod";

/** One stored cart line. The browser keeps only these three fields (CART.md section 1). */
export const cartItemSchema = z.object({
  variantId: z.string().regex(/^\d+$/),
  qty: z.number().int().min(1),
  addedAt: z.number().int().nonnegative(),
});
export type CartItem = z.infer<typeof cartItemSchema>;

export const cartItemsSchema = z.array(cartItemSchema);
