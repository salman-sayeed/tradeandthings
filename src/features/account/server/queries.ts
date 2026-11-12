import "server-only";
import { z } from "zod";
import { createCustomerClient } from "@/lib/supabase/customer";
import { ORDERS_PER_PAGE } from "../schemas";
import type { AccountOrderPage, PhoneRequestView, SavedAddress } from "../types";

// Reads for the /account pages (ACCOUNT.md). The customer's own session client: RLS and the
// account_* functions only ever return this customer's rows. Callers ran requireCustomer().

const orderRowSchema = z.object({
  order_number: z.string(),
  placed_at: z.string(),
  status: z.enum(["pending_confirmation", "confirmed", "packed", "shipped", "delivered", "cancelled", "returned"]),
  payment_status: z.enum(["unpaid", "awaiting_verification", "paid", "refunded"]),
  payment_method_label: z.string(),
  needs_payment_proof: z.boolean(),
  total: z.number(),
  item_count: z.number(),
  image_url: z.string().nullable(),
  payment_deadline: z.string().nullable(),
});
const orderPageSchema = z.object({ total: z.number(), rows: z.array(orderRowSchema) });

/** Newest first, 10 per page. Orders placed while logged in only (orders.user_id). */
export async function getAccountOrders(page: number): Promise<AccountOrderPage> {
  const supabase = await createCustomerClient();
  const { data, error } = await supabase.rpc("account_orders", { p_page: page });
  if (error) console.error("[account_orders]", error.message);
  const parsed = orderPageSchema.safeParse(data);
  if (!parsed.success) return { rows: [], total: 0, page, pages: 0 };
  return {
    total: parsed.data.total,
    page,
    pages: Math.ceil(parsed.data.total / ORDERS_PER_PAGE),
    rows: parsed.data.rows.map((r) => ({
      orderNumber: r.order_number,
      placedAt: r.placed_at,
      status: r.status,
      paymentStatus: r.payment_status,
      paymentMethodLabel: r.payment_method_label,
      needsPaymentProof: r.needs_payment_proof,
      total: r.total,
      itemCount: r.item_count,
      imageUrl: r.image_url,
      paymentDeadline: r.payment_deadline,
    })),
  };
}

/** Saved addresses, default first. */
export async function getAddresses(): Promise<SavedAddress[]> {
  const supabase = await createCustomerClient();
  const { data, error } = await supabase
    .from("customer_addresses")
    .select("id, label, full_name, phone, district_id, area_id, address, is_default, districts(name), areas(name)")
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) {
    console.error("[getAddresses]", error.message);
    return [];
  }
  return data.map((a) => ({
    id: a.id,
    label: a.label,
    fullName: a.full_name,
    phone: a.phone,
    districtId: String(a.district_id),
    districtName: a.districts?.name ?? "",
    areaId: String(a.area_id),
    areaName: a.areas?.name ?? "",
    address: a.address,
    isDefault: a.is_default,
  }));
}

/** The latest phone request when it is still open, or was rejected (the customer sees why). */
export async function getPhoneRequest(): Promise<PhoneRequestView | null> {
  const supabase = await createCustomerClient();
  const { data } = await supabase
    .from("phone_change_requests")
    .select("status, new_phone, note, created_at")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  if (data.status === "pending") return { status: "pending", newPhone: data.new_phone, requestedAt: data.created_at };
  if (data.status === "rejected") return { status: "rejected", newPhone: data.new_phone, note: data.note };
  return null;
}
