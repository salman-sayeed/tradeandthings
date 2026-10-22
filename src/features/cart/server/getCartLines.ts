import "server-only";
import { runQuote } from "@/features/checkout/server/quote";
import { cartRequestSchema, type CartLineData, type CartResponse } from "../schemas";

/**
 * Live name, image, size, price and stock for the stored cart lines (CART.md section 5).
 * Uses quote_order, the same calculation as checkout. Each line is sent with qty 1, so the
 * result never depends on the stored quantity: the drawer compares quantity and stock itself.
 */
export async function getCartLines(body: unknown): Promise<CartResponse> {
  const parsed = cartRequestSchema.safeParse(body);
  if (!parsed.success) return { ok: false };
  const ids = [...new Set(parsed.data.items.map((i) => i.variantId))];

  const quote = await runQuote({ items: ids.map((variantId) => ({ variantId, qty: 1 })) });
  if (!quote) return { ok: false };

  const byId = new Map(quote.lines.map((l) => [l.variant_id, l]));
  const lines: CartLineData[] = ids.map((variantId) => {
    const l = byId.get(variantId);
    if (!l) return { variantId, available: false, sku: "", name: "", slug: "", imageUrl: null, sizeLabel: "", unitPrice: 0, stock: 0 };
    return {
      variantId,
      available: true,
      sku: l.sku,
      name: l.name,
      slug: l.slug,
      imageUrl: l.image_url,
      sizeLabel: l.size_label,
      unitPrice: l.unit_price,
      stock: l.stock,
    };
  });
  return { ok: true, lines };
}
