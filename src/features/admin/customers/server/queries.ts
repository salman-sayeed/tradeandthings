import "server-only";
import { createSessionClient } from "@/lib/supabase/server";

// Reads for /admin/customers (docs/ADMIN.md 4.4). Built from orders (customers table and the
// customer_stats view), not accounts. Callers have already run requireStaff().

export const PAGE_SIZE = 25;

export type CustomerRow = {
  id: number;
  phone: string;
  name: string;
  orders: number;
  delivered: number;
  cancelled: number;
  returned: number;
  totalSpent: number;
  lastOrderAt: string;
  blocked: boolean;
};

export type CustomerDetail = CustomerRow & {
  email: string | null;
  note: string | null;
  firstOrderAt: string;
  recentOrders: { orderNumber: string; placedAt: string; total: number; status: string }[];
};

type StatsRow = {
  id: number | null; phone: string | null; full_name: string | null; orders: number | null; delivered: number | null;
  cancelled: number | null; returned: number | null; total_spent: number | null; last_order_at: string | null; blocked: boolean | null;
};

const toRow = (c: StatsRow): CustomerRow => ({
  id: c.id ?? 0,
  phone: c.phone ?? "",
  name: c.full_name ?? "",
  orders: c.orders ?? 0,
  delivered: c.delivered ?? 0,
  cancelled: c.cancelled ?? 0,
  returned: c.returned ?? 0,
  totalSpent: c.total_spent ?? 0,
  lastOrderAt: c.last_order_at ?? "",
  blocked: c.blocked ?? false,
});

const COLUMNS = "id, phone, full_name, email, note, first_order_at, last_order_at, orders, delivered, cancelled, returned, total_spent, blocked";

export type CustomerSort = "last" | "spent" | "orders";
const SORT_COLUMN = { last: "last_order_at", spent: "total_spent", orders: "orders" } as const;

export async function listCustomers(
  page: number, q: string, { sort = "last", blocked }: { sort?: CustomerSort; blocked?: boolean } = {},
): Promise<{ rows: CustomerRow[]; total: number }> {
  const supabase = await createSessionClient();
  let request = supabase
    .from("customer_stats")
    .select(COLUMNS, { count: "exact" })
    .order(SORT_COLUMN[sort], { ascending: false, nullsFirst: false })
    .order("id", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (blocked !== undefined) request = request.eq("blocked", blocked);
  const digits = q.replace(/\D/g, "").replace(/^880?(?=1)/, "0");
  const words = q.replace(/[^\p{L}\p{N} .'-]/gu, " ").replace(/\s+/g, " ").trim();
  if (digits.length >= 4) request = request.ilike("phone", `%${digits}%`);
  else if (words) request = request.ilike("full_name", `%${words}%`);
  const { data, count, error } = await request;
  if (error) throw new Error(`listCustomers: ${error.message}`);
  return { rows: (data ?? []).map(toRow), total: count ?? 0 };
}

export async function getCustomer(id: number): Promise<CustomerDetail | null> {
  const supabase = await createSessionClient();
  const [customer, orders] = await Promise.all([
    supabase.from("customer_stats").select(COLUMNS).eq("id", id).maybeSingle(),
    supabase
      .from("orders")
      .select("order_number, placed_at, total, status")
      .eq("customer_id", id)
      .order("placed_at", { ascending: false })
      .limit(50),
  ]);
  if (customer.error) throw new Error(`getCustomer: ${customer.error.message}`);
  if (!customer.data?.id) return null;
  const c = customer.data;
  return {
    ...toRow(c),
    email: c.email,
    note: c.note,
    firstOrderAt: c.first_order_at ?? "",
    recentOrders: (orders.data ?? []).map((o) => ({ orderNumber: o.order_number, placedAt: o.placed_at, total: o.total, status: o.status })),
  };
}

export type PhoneRequestRow = {
  id: number;
  name: string;
  email: string;
  oldPhone: string;
  newPhone: string;
  requestedAt: string;
};

/** Open phone change requests, oldest first (ACCOUNT.md section 5): staff call the new number. */
export async function listPhoneRequests(): Promise<PhoneRequestRow[]> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.rpc("admin_phone_requests");
  if (error) throw new Error(`listPhoneRequests: ${error.message}`);
  return (data ?? []).map((r) => ({
    id: r.id, name: r.full_name, email: r.email, oldPhone: r.old_phone, newPhone: r.new_phone, requestedAt: r.created_at,
  }));
}

export type AccountRow = {
  userId: string;
  name: string;
  phone: string | null;
  email: string;
  /** Staff released the phone and the customer has not added a new one yet. */
  phoneRequired: boolean;
  /** "google", "email" or both (a Google login has no password) */
  providers: string[];
  createdAt: string;
};

/**
 * Accounts (customer logins, not the order record) by phone, email or name, for the release-phone
 * tool (AUTH.md section 9). System Admin only: admin_find_accounts checks the role and 2FA itself.
 */
export async function findAccounts(query: string): Promise<AccountRow[]> {
  if (query.trim().length < 3) return [];
  const supabase = await createSessionClient();
  const { data, error } = await supabase.rpc("admin_find_accounts", { p_query: query });
  if (error) throw new Error(`findAccounts: ${error.message}`);
  return (data ?? []).map((a) => ({
    userId: a.user_id, name: a.full_name, phone: a.phone, email: a.email, phoneRequired: a.phone_required,
    providers: a.providers ?? [], createdAt: a.created_at,
  }));
}
