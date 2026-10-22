import "server-only";
import { normalizePhone, quoteRequestSchema } from "../schemas";
import type { CheckoutQuote, QuoteResponse } from "../types";
import { couponCheckAllowed, recordFailedCoupon } from "./coupons";
import { runQuote, type DbQuote } from "./quote";

/** The on-screen preview for POST /api/checkout/quote: the same quote_order that places the order. */
export async function getCheckoutQuote(body: unknown, ip: string | null): Promise<QuoteResponse> {
  const parsed = quoteRequestSchema.safeParse(body);
  if (!parsed.success) return { ok: false };
  const { items, districtId, areaId, phone } = parsed.data;
  let couponCode = parsed.data.couponCode || null;

  let limited = false;
  if (couponCode && !(await couponCheckAllowed(ip))) {
    couponCode = null;
    limited = true;
  }

  const quote = await runQuote({
    items,
    districtId: districtId && areaId ? districtId : null,
    areaId: districtId && areaId ? areaId : null,
    couponCode,
    phone: phone ? normalizePhone(phone) : null,
  });
  if (!quote) return { ok: false };
  if (couponCode && quote.coupon && !quote.coupon.valid && quote.coupon.min_order === undefined) {
    await recordFailedCoupon(ip); // unknown, expired or used up: what guessing produces
  }
  const result = toCheckoutQuote(quote);
  if (limited) {
    result.coupon = { code: parsed.data.couponCode!, valid: false, message: "Too many coupon tries. Please wait a few minutes." };
  }
  return { ok: true, quote: result };
}

function toCheckoutQuote(q: DbQuote): CheckoutQuote {
  return {
    lines: q.lines.map((l) => ({
      variantId: l.variant_id,
      available: true,
      sku: l.sku,
      name: l.name,
      slug: l.slug,
      imageUrl: l.image_url,
      sizeLabel: l.size_label,
      unitPrice: l.unit_price,
      stock: l.stock,
    })),
    subtotal: q.subtotal,
    deliveryCharge: q.delivery_charge,
    discount: q.discount,
    total: q.total,
    coupon: q.coupon ? { code: q.coupon.code, valid: q.coupon.valid, message: q.coupon.message } : null,
  };
}
