import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import type { StockQuery } from "../schemas";

// Reads for /admin/stock (docs/ADMIN.md 4.7). Session client: the admin RLS policies decide
// what comes back. Callers have already run requireStaff().

export const PAGE_SIZE = 25;
const MOVEMENTS_SHOWN = 50;

export type VariantRow = {
  id: number;
  sku: string;
  productId: number;
  productName: string;
  sizeLabel: string;
  stock: number;
  active: boolean;
  thumbUrl: string | null;
};

export type Movement = {
  id: number;
  at: string;
  type: string;
  change: number;
  units: number;
  reason: string | null;
  consignment: string | null;
  orderNumber: string | null;
  by: string;
};

export type VariantStock = VariantRow & { productCode: string; movements: Movement[] };

export type ConsignmentRow = {
  id: number;
  number: string;
  receivedOn: string;
  origin: string | null;
  note: string | null;
  unitsIn: number;
};

export type StockOptions = {
  consignments: { id: number; number: string; receivedOn: string }[];
  origins: { id: number; name: string }[];
};

/** Letters, digits, spaces and hyphens only: enough for names and SKUs, safe inside a filter. */
const cleanSearch = (q: string) => q.replace(/[^A-Za-z0-9 -]/g, " ").replace(/\s+/g, " ").trim();

const range = (page: number) => [(page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1] as const;

type VariantSelect = {
  id: number; sku: string; product_id: number; size_label: string; stock_qty: number; active: boolean;
  products: { name: string; product_images?: { url_400: string; position: number }[] } | null;
};
const VARIANT_COLUMNS = "id, sku, product_id, size_label, stock_qty, active, products(name, product_images(url_400, position))";
const toRow = (v: VariantSelect): VariantRow => ({
  id: v.id,
  sku: v.sku,
  productId: v.product_id,
  productName: v.products?.name ?? "",
  sizeLabel: v.size_label,
  stock: v.stock_qty,
  active: v.active,
  thumbUrl: [...(v.products?.product_images ?? [])].sort((a, b) => a.position - b.position)[0]?.url_400 ?? null,
});

/** Every size by SKU, or those whose SKU or product name matches the search. */
export async function searchVariants(query: Pick<StockQuery, "q" | "page">): Promise<{ rows: VariantRow[]; total: number }> {
  const q = cleanSearch(query.q);
  const supabase = await createSessionClient();
  let request = supabase.from("variants").select(VARIANT_COLUMNS, { count: "exact" });
  if (q) {
    const { data: byName } = await supabase.from("products").select("id").ilike("name", `%${q}%`).limit(200);
    const ids = (byName ?? []).map((p) => p.id);
    const filters = [`sku.ilike.%${q}%`];
    if (ids.length) filters.push(`product_id.in.(${ids.join(",")})`);
    request = request.or(filters.join(","));
  }
  const { data, count, error } = await request.order("sku").range(...range(query.page));
  if (error) throw new Error(`searchVariants: ${error.message}`);
  return { rows: (data ?? []).map(toRow), total: count ?? 0 };
}

/** The low-stock threshold setting (checkout.low_stock_threshold, default 5). */
export async function lowStockThreshold(): Promise<number> {
  const supabase = await createSessionClient();
  const { data } = await supabase.from("settings").select("value").eq("key", "checkout.low_stock_threshold").maybeSingle();
  const n = Number(data?.value);
  return Number.isInteger(n) && n >= 0 ? n : 5;
}

/** Active sizes of live products at or below the threshold, emptiest first. */
export async function listLowStock(page: number): Promise<{ rows: VariantRow[]; total: number; threshold: number }> {
  const threshold = await lowStockThreshold();
  const supabase = await createSessionClient();
  const { data, count, error } = await supabase
    .from("variants")
    .select("id, sku, product_id, size_label, stock_qty, active, products!inner(name, product_images(url_400, position))", { count: "exact" })
    .eq("active", true)
    .lte("stock_qty", threshold)
    .eq("products.active", true)
    .is("products.deleted_at", null)
    .order("stock_qty")
    .order("sku")
    .range(...range(page));
  if (error) throw new Error(`listLowStock: ${error.message}`);
  return { rows: (data ?? []).map(toRow), total: count ?? 0, threshold };
}

/** Staff names for the "who" column (created_by has no foreign key to staff). */
async function staffNames(supabase: Awaited<ReturnType<typeof createSessionClient>>, ids: string[]) {
  if (!ids.length) return new Map<string, string>();
  const { data } = await supabase.from("staff").select("user_id, full_name").in("user_id", ids);
  return new Map((data ?? []).map((s) => [s.user_id, s.full_name]));
}

export async function getVariantStock(variantId: number): Promise<VariantStock | null> {
  const supabase = await createSessionClient();
  const [variant, movements] = await Promise.all([
    supabase
      .from("variants")
      .select("id, sku, product_id, size_label, stock_qty, active, products(name, product_code, product_images(url_400, position))")
      .eq("id", variantId)
      .maybeSingle(),
    supabase
      .from("stock_movements")
      .select("id, created_at, type, qty_change, units, reason, created_by, consignments(number), orders(order_number)")
      .eq("variant_id", variantId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(MOVEMENTS_SHOWN),
  ]);
  if (variant.error) throw new Error(`getVariantStock: ${variant.error.message}`);
  if (movements.error) throw new Error(`getVariantStock: ${movements.error.message}`);
  if (!variant.data) return null;

  const rows = movements.data ?? [];
  const names = await staffNames(supabase, [...new Set(rows.map((m) => m.created_by).filter((v): v is string => !!v))]);
  return {
    ...toRow(variant.data),
    productCode: variant.data.products?.product_code ?? "",
    movements: rows.map((m) => ({
      id: m.id,
      at: m.created_at,
      type: m.type,
      change: m.qty_change,
      units: m.units,
      reason: m.reason,
      consignment: m.consignments?.number ?? null,
      orderNumber: m.orders?.order_number ?? null,
      by: m.created_by ? (names.get(m.created_by) ?? "Staff") : m.orders ? "Order" : "System",
    })),
  };
}

/** Recent consignments and the origins list, for the Adjust form. */
export async function getStockOptions(): Promise<StockOptions> {
  const supabase = await createSessionClient();
  const [consignments, origins] = await Promise.all([
    supabase.from("consignments").select("id, number, received_on").order("received_on", { ascending: false }).order("id", { ascending: false }).limit(50),
    supabase.from("origins").select("id, name").order("sort_order"),
  ]);
  const error = consignments.error ?? origins.error;
  if (error) throw new Error(`getStockOptions: ${error.message}`);
  return {
    consignments: (consignments.data ?? []).map((c) => ({ id: c.id, number: c.number, receivedOn: c.received_on })),
    origins: origins.data ?? [],
  };
}

export async function listConsignments(page: number): Promise<{ rows: ConsignmentRow[]; total: number }> {
  const supabase = await createSessionClient();
  const { data, count, error } = await supabase
    .from("consignments")
    .select("id, number, received_on, note, origins(name), stock_movements(units, type)", { count: "exact" })
    .order("received_on", { ascending: false })
    .order("id", { ascending: false })
    .range(...range(page));
  if (error) throw new Error(`listConsignments: ${error.message}`);
  return {
    total: count ?? 0,
    rows: (data ?? []).map((c) => ({
      id: c.id,
      number: c.number,
      receivedOn: c.received_on,
      origin: c.origins?.name ?? null,
      note: c.note,
      unitsIn: c.stock_movements.filter((m) => m.type === "stock_in").reduce((sum, m) => sum + m.units, 0),
    })),
  };
}

/** How many sizes are low (dashboard count). Same rule as listLowStock. */
export async function countLowStock(): Promise<number> {
  const threshold = await lowStockThreshold();
  const supabase = await createSessionClient();
  const { count, error } = await supabase
    .from("variants")
    .select("id, products!inner(id)", { count: "exact", head: true })
    .eq("active", true)
    .lte("stock_qty", threshold)
    .eq("products.active", true)
    .is("products.deleted_at", null);
  if (error) throw new Error(`countLowStock: ${error.message}`);
  return count ?? 0;
}
