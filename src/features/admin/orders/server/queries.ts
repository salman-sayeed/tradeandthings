import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { todayInDhaka } from "@/lib/format-date";
import { ORDER_NUMBER, type OrderListQuery } from "../schemas";
import { ORDER_STATUSES, type OrderStatus } from "../status";

// Reads for /admin/orders (docs/ADMIN.md 4.3). Session client: admin RLS decides what comes
// back. Callers have already run requireStaff().

export const PAGE_SIZE = 25;

export type OrderRow = {
  id: number;
  orderNumber: string;
  placedAt: string;
  customerName: string;
  phone: string;
  total: number;
  paymentMethod: string;
  status: string;
  paymentStatus: string;
  channel: string;
  /** false: the customer left the address empty; staff call them */
  hasAddress: boolean;
};

export type Option = { code: string; label: string };

export type CustomerFigures = {
  id: number;
  orders: number;
  delivered: number;
  cancelled: number;
  returned: number;
  totalSpent: number;
  note: string | null;
};

export type OrderDetail = {
  id: number;
  orderNumber: string;
  channel: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  paymentMethodLabel: string;
  placedAt: string;
  subtotal: number;
  deliveryCharge: number;
  discount: number;
  couponCode: string | null;
  total: number;
  paidAmount: number;
  dueAmount: number;
  customerName: string;
  phone: string;
  email: string | null;
  /** null: the customer left it empty */
  address: string | null;
  areaName: string;
  districtName: string;
  note: string | null;
  adminNote: string | null;
  ip: string | null;
  unverified: boolean;
  courierName: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  cancelReason: string | null;
  /** Outcome of the confirmation email; null when not sent yet (or there is no email) */
  confirmationEmail: { status: "sent" | "failed" | "skipped" | null; at: string | null };
  items: { id: number; sku: string; name: string; sizeLabel: string; unitPrice: number; qty: number; lineTotal: number; returnOutcome: string | null }[];
  payments: { id: number; method: string; amount: number; reference: string | null; sender: string | null; status: string; note: string | null; createdAt: string }[];
  history: { status: string; note: string | null; by: string | null; at: string }[];
  risk: { samePhone24h: number; sameIp24h: number; phoneBlocked: boolean; ipBlocked: boolean };
  customer: CustomerFigures | null;
  /** Placed while logged in (ACCOUNT.md): the account, kept even after the customer deleted it */
  account: { name: string; phone: string; email: string; deleted: boolean } | null;
};

/** Start and end (exclusive) of a Dhaka calendar day, as ISO timestamps. */
export function dhakaDayRange(day: string): [string, string] {
  const start = new Date(`${day}T00:00:00+06:00`);
  return [start.toISOString(), new Date(start.getTime() + 24 * 60 * 60 * 1000).toISOString()];
}

/** Digits and the TT- prefix only: safe inside a PostgREST filter. */
const cleanSearch = (q: string) => q.toUpperCase().replace(/[^0-9TA-Z-]/g, "").slice(0, 20);

export async function listOrders(query: OrderListQuery): Promise<{ rows: OrderRow[]; total: number }> {
  const supabase = await createSessionClient();
  const pending = query.status === "pending_confirmation";
  let request = supabase
    .from("orders")
    .select("id, order_number, placed_at, customer_name, phone, total, payment_method, status, payment_status, channel, address", { count: "exact" })
    // The confirmation queue is worked oldest first; any other view shows the newest first.
    .order("placed_at", { ascending: pending })
    .range((query.page - 1) * PAGE_SIZE, query.page * PAGE_SIZE - 1);

  if (query.status !== "all") request = request.eq("status", query.status);
  if (query.payment) request = request.eq("payment_status", query.payment);
  if (query.method) request = request.eq("payment_method", query.method);
  if (query.channel) request = request.eq("channel", query.channel);
  if (query.date) {
    const [from, to] = dhakaDayRange(query.date === "today" ? todayInDhaka() : query.date);
    request = request.gte("placed_at", from).lt("placed_at", to);
  }

  const q = cleanSearch(query.q);
  if (q) {
    if (ORDER_NUMBER.test(q)) request = request.eq("order_number", q);
    else {
      const digits = q.replace(/\D/g, "").replace(/^880?(?=1)/, "0");
      request = digits.length >= 4
        ? request.or(`order_number.ilike.%${digits}%,phone.ilike.%${digits}%`)
        : request.eq("order_number", q);
    }
  }

  const { data, count, error } = await request;
  if (error) throw new Error(`listOrders: ${error.message}`);
  return {
    total: count ?? 0,
    rows: (data ?? []).map((o) => ({
      id: o.id,
      orderNumber: o.order_number,
      placedAt: o.placed_at,
      customerName: o.customer_name,
      phone: o.phone,
      total: o.total,
      paymentMethod: o.payment_method,
      status: o.status,
      paymentStatus: o.payment_status,
      channel: o.channel,
      hasAddress: Boolean(o.address?.trim()),
    })),
  };
}

/** Orders per status for the list's tabs: one small head count each, in parallel (no migration). */
export async function countOrdersByStatus(): Promise<Record<OrderStatus | "all", number>> {
  const supabase = await createSessionClient();
  const head = (status?: OrderStatus) => {
    const request = supabase.from("orders").select("id", { count: "exact", head: true });
    return status ? request.eq("status", status) : request;
  };
  const results = await Promise.all([...ORDER_STATUSES.map((s) => head(s)), head()]);
  const failed = results.find((r) => r.error)?.error;
  if (failed) throw new Error(`countOrdersByStatus: ${failed.message}`);
  const counts = Object.fromEntries(ORDER_STATUSES.map((s, i) => [s, results[i]!.count ?? 0])) as Record<OrderStatus, number>;
  return { ...counts, all: results.at(-1)!.count ?? 0 };
}

/** Payment methods and channels, for the filters and the Record payment form. */
export async function getOrderOptions(): Promise<{ methods: Option[]; channels: Option[] }> {
  const supabase = await createSessionClient();
  const [methods, channels] = await Promise.all([
    supabase.from("payment_methods").select("code, label").order("sort_order"),
    supabase.from("order_channels").select("code, label").order("sort_order"),
  ]);
  const error = methods.error ?? channels.error;
  if (error) throw new Error(`getOrderOptions: ${error.message}`);
  return { methods: methods.data ?? [], channels: channels.data ?? [] };
}

export async function getCustomerFigures(customerId: number): Promise<CustomerFigures | null> {
  const supabase = await createSessionClient();
  const { data } = await supabase
    .from("customer_stats")
    .select("id, orders, delivered, cancelled, returned, total_spent, note")
    .eq("id", customerId)
    .maybeSingle();
  if (!data?.id) return null;
  return {
    id: data.id,
    orders: data.orders ?? 0,
    delivered: data.delivered ?? 0,
    cancelled: data.cancelled ?? 0,
    returned: data.returned ?? 0,
    totalSpent: data.total_spent ?? 0,
    note: data.note,
  };
}

export async function getOrder(orderNumber: string): Promise<OrderDetail | null> {
  const supabase = await createSessionClient();
  const { data: o, error } = await supabase
    .from("orders")
    .select(`id, order_number, channel, status, payment_status, payment_method, placed_at, subtotal, delivery_charge,
      discount, coupon_code, total, paid_amount, due_amount, customer_id, customer_name, phone, email, address,
      area_name, district_name, note, admin_note, ip, unverified, courier_name, tracking_number, tracking_url,
      cancel_reason, confirmation_email_status, confirmation_email_at, user_id, payment_methods(label),
      order_items(id, sku, product_name, size_label, unit_price, qty, line_total, return_outcome),
      order_payments(id, method, amount, reference, sender, status, note, created_at),
      order_status_history(status, note, changed_label, changed_at)`)
    .eq("order_number", orderNumber)
    .maybeSingle();
  if (error) throw new Error(`getOrder: ${error.message}`);
  if (!o) return null;

  const [risk, customer, accounts] = await Promise.all([
    supabase.rpc("order_risk", { p_order_id: o.id }),
    o.customer_id ? getCustomerFigures(o.customer_id) : Promise.resolve(null),
    o.user_id ? supabase.rpc("admin_accounts", { p_user_ids: [o.user_id] }) : Promise.resolve(null),
  ]);
  const acc = accounts?.data?.[0];
  const r = (risk.data ?? {}) as Record<string, unknown>;

  return {
    id: o.id,
    orderNumber: o.order_number,
    channel: o.channel,
    status: o.status,
    paymentStatus: o.payment_status,
    paymentMethod: o.payment_method,
    paymentMethodLabel: o.payment_methods?.label ?? o.payment_method,
    placedAt: o.placed_at,
    subtotal: o.subtotal,
    deliveryCharge: o.delivery_charge,
    discount: o.discount,
    couponCode: o.coupon_code,
    total: o.total,
    paidAmount: o.paid_amount,
    dueAmount: o.due_amount ?? Math.max(o.total - o.paid_amount, 0),
    customerName: o.customer_name,
    phone: o.phone,
    email: o.email,
    address: o.address,
    areaName: o.area_name,
    districtName: o.district_name,
    note: o.note,
    adminNote: o.admin_note,
    ip: o.ip as string | null,
    unverified: o.unverified,
    courierName: o.courier_name,
    trackingNumber: o.tracking_number,
    trackingUrl: o.tracking_url,
    cancelReason: o.cancel_reason,
    confirmationEmail: {
      status: o.confirmation_email_status as OrderDetail["confirmationEmail"]["status"],
      at: o.confirmation_email_at,
    },
    items: o.order_items
      .sort((a, b) => a.id - b.id)
      .map((i) => ({
        id: i.id, sku: i.sku, name: i.product_name, sizeLabel: i.size_label, unitPrice: i.unit_price,
        qty: i.qty, lineTotal: i.line_total, returnOutcome: i.return_outcome,
      })),
    payments: o.order_payments
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((p) => ({
        id: p.id, method: p.method, amount: p.amount, reference: p.reference, sender: p.sender,
        status: p.status, note: p.note, createdAt: p.created_at,
      })),
    history: o.order_status_history
      .sort((a, b) => a.changed_at.localeCompare(b.changed_at))
      .map((h) => ({ status: h.status, note: h.note, by: h.changed_label, at: h.changed_at })),
    risk: {
      samePhone24h: Number(r.same_phone_24h ?? 0),
      sameIp24h: Number(r.same_ip_24h ?? 0),
      phoneBlocked: r.phone_blocked === true,
      ipBlocked: r.ip_blocked === true,
    },
    customer,
    account: acc ? { name: acc.full_name, phone: acc.phone, email: acc.email, deleted: acc.deleted_at !== null } : null,
  };
}
