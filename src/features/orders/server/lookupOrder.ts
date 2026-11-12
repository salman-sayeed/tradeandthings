import "server-only";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/admin";
import { lookupSchema } from "../schemas";
import type { LookupResult, OrderView } from "../types";

// Order number + phone -> the customer's view (TRACK-ORDER.md section 2). Rate limited per IP.
// Every failure gives the same message, so nobody can learn which order numbers exist.

export const NOT_FOUND = "We could not find an order with this number and phone";
const TOO_MANY = "Too many tries. Please wait a few minutes and try again.";

const orderSchema = z.object({
  order_number: z.string(),
  status: z.enum(["pending_confirmation", "confirmed", "packed", "shipped", "delivered", "cancelled", "returned"]),
  payment_status: z.enum(["unpaid", "awaiting_verification", "paid", "refunded"]),
  payment_method: z.string(),
  payment_method_label: z.string(),
  needs_payment_proof: z.boolean(),
  payment_instructions: z.string().nullable(),
  subtotal: z.number(), delivery_charge: z.number(), discount: z.number(), total: z.number(),
  paid_amount: z.number(), due_amount: z.number(),
  customer_name: z.string(), phone_masked: z.string(),
  address: z.string().nullable(), district_name: z.string(), area_name: z.string(), note: z.string().nullable(),
  courier_name: z.string().nullable(), tracking_number: z.string().nullable(), tracking_url: z.string().nullable(),
  placed_at: z.string(),
  payment_deadline: z.string().nullable(),
  last_payment: z
    .object({ status: z.enum(["submitted", "verified", "rejected"]), reference: z.string().nullable(), note: z.string().nullable() })
    .nullable(),
  items: z.array(z.object({
    sku: z.string(), name: z.string(), size_label: z.string(), unit_price: z.number(), qty: z.number(),
    line_total: z.number(), image_url: z.string().nullable(),
  })),
  history: z.array(z.object({ status: z.string(), at: z.string() })),
});

export async function lookupOrder(body: unknown, ip: string | null): Promise<LookupResult> {
  const parsed = lookupSchema.safeParse(body);
  if (!parsed.success) return { ok: false, message: NOT_FOUND };

  // Only failed tries count (customers reloading their own order share IPs on mobile networks).
  const db = createServiceClient();
  const key = ip ?? "unknown";
  const limit = await db.rpc("rate_limit_hit", { p_bucket: "order_lookup", p_key: key, p_record: false });
  if (limit.error || limit.data !== true) return { ok: false, message: TOO_MANY };

  const { data, error } = await db.rpc("get_customer_order", { p_order_number: parsed.data.number, p_phone: parsed.data.phone });
  if (error) console.error("[get_customer_order]", error.message);
  const order = orderSchema.safeParse(data);
  if (error || !order.success) {
    await db.rpc("rate_limit_hit", { p_bucket: "order_lookup", p_key: key });
    return { ok: false, message: NOT_FOUND };
  }
  return { ok: true, order: toView(order.data) };
}

/** get_customer_order's JSON (also returned by account_order) as the page's view, or null. */
export function parseCustomerOrder(data: unknown): OrderView | null {
  const order = orderSchema.safeParse(data);
  return order.success ? toView(order.data) : null;
}

function toView(o: z.infer<typeof orderSchema>): OrderView {
  return {
    orderNumber: o.order_number,
    status: o.status,
    paymentStatus: o.payment_status,
    paymentMethod: o.payment_method,
    paymentMethodLabel: o.payment_method_label,
    needsPaymentProof: o.needs_payment_proof,
    paymentInstructions: o.payment_instructions,
    subtotal: o.subtotal,
    deliveryCharge: o.delivery_charge,
    discount: o.discount,
    total: o.total,
    paidAmount: o.paid_amount,
    dueAmount: o.due_amount,
    customerName: o.customer_name,
    phoneMasked: o.phone_masked,
    address: o.address,
    districtName: o.district_name,
    areaName: o.area_name,
    note: o.note,
    courierName: o.courier_name,
    trackingNumber: o.tracking_number,
    trackingUrl: o.tracking_url,
    placedAt: o.placed_at,
    paymentDeadline: o.payment_deadline,
    lastPayment: o.last_payment,
    items: o.items.map((i) => ({
      sku: i.sku, name: i.name, sizeLabel: i.size_label, unitPrice: i.unit_price, qty: i.qty,
      lineTotal: i.line_total, imageUrl: i.image_url,
    })),
    history: o.history,
  };
}
