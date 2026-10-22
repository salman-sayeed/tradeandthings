import "server-only";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/admin";

// The ONE price calculation (CHECKOUT.md sections 1 and 9): the database function quote_order,
// used for the cart drawer's live data, the checkout preview and (inside place_order) the order.

const quoteLineSchema = z.object({
  variant_id: z.coerce.string(),
  sku: z.string(),
  name: z.string(),
  slug: z.string(),
  size_label: z.string(),
  unit_price: z.number().int(),
  qty: z.number().int(),
  line_total: z.number().int(),
  image_url: z.string().nullable(),
  stock: z.number().int(),
});

const quoteSchema = z.object({
  lines: z.array(quoteLineSchema),
  subtotal: z.number().int(),
  delivery_charge: z.number().int().nullable(),
  discount: z.number().int(),
  total: z.number().int(),
  coupon: z
    .object({ code: z.string(), valid: z.boolean(), message: z.string(), min_order: z.number().int().optional() })
    .nullable(),
  problems: z.array(z.object({ variant_id: z.coerce.string(), problem: z.string() })),
});

export type DbQuote = z.infer<typeof quoteSchema>;
export type DbQuoteLine = z.infer<typeof quoteLineSchema>;

export type QuoteInput = {
  items: { variantId: string; qty: number }[];
  districtId?: number | null;
  areaId?: number | null;
  couponCode?: string | null;
  phone?: string | null;
};

/** Runs quote_order. Returns null on any error (bad area, empty list, database down). */
export async function runQuote(input: QuoteInput): Promise<DbQuote | null> {
  const { data, error } = await createServiceClient().rpc("quote_order", {
    p_items: input.items.map((i) => ({ variant_id: Number(i.variantId), qty: i.qty })),
    p_district_id: input.districtId ?? undefined,
    p_area_id: input.areaId ?? undefined,
    p_coupon_code: input.couponCode || undefined,
    p_phone: input.phone || undefined,
  });
  if (error) {
    console.error("[quote_order]", error.message);
    return null;
  }
  const parsed = quoteSchema.safeParse(data);
  if (!parsed.success) {
    console.error("[quote_order] unexpected shape", parsed.error.issues[0]);
    return null;
  }
  return parsed.data;
}
