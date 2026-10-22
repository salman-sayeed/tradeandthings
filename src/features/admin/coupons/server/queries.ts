import "server-only";
import type { CouponState } from "../schemas";
import { createSessionClient } from "@/lib/supabase/server";

// Reads for /admin/coupons (docs/ADMIN.md 4.10). Callers have already run requireStaff().

export const PAGE_SIZE = 25;

export type CouponRow = {
  id: number;
  code: string;
  type: "percent" | "fixed";
  value: number;
  maxDiscount: number | null;
  minOrder: number | null;
  startsAt: string | null;
  endsAt: string | null;
  usageLimit: number | null;
  perPhoneLimit: number | null;
  active: boolean;
  /** Uses so far (orders placed with it and not cancelled). */
  uses: number;
};

const COLUMNS = "id, code, type, value, max_discount, min_order, starts_at, ends_at, usage_limit, per_phone_limit, active";
type Row = {
  id: number; code: string; type: string; value: number; max_discount: number | null; min_order: number | null;
  starts_at: string | null; ends_at: string | null; usage_limit: number | null; per_phone_limit: number | null; active: boolean;
};

async function withUses(rows: Row[]): Promise<CouponRow[]> {
  const supabase = await createSessionClient();
  const counts = await Promise.all(
    rows.map((r) =>
      supabase.from("coupon_uses").select("id", { count: "exact", head: true }).eq("coupon_id", r.id).is("released_at", null),
    ),
  );
  return rows.map((r, i) => ({
    id: r.id, code: r.code, type: r.type as CouponRow["type"], value: r.value, maxDiscount: r.max_discount,
    minOrder: r.min_order, startsAt: r.starts_at, endsAt: r.ends_at, usageLimit: r.usage_limit,
    perPhoneLimit: r.per_phone_limit, active: r.active, uses: counts[i]?.count ?? 0,
  }));
}

export async function listCoupons(page: number, q: string, state: CouponState = "all"): Promise<{ rows: CouponRow[]; total: number }> {
  const supabase = await createSessionClient();
  const now = new Date().toISOString();
  let request = supabase
    .from("coupons")
    .select(COLUMNS, { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const clean = q.replace(/[^A-Za-z0-9-]/g, "");
  if (clean) request = request.ilike("code", `%${clean}%`);
  // Same rules as couponState in ../schemas.ts.
  if (state === "disabled") request = request.eq("active", false);
  if (state === "expired") request = request.eq("active", true).lte("ends_at", now);
  // Timestamps are quoted inside or(): they hold reserved characters (. and :).
  const notEnded = `ends_at.is.null,ends_at.gt."${now}"`;
  if (state === "scheduled") request = request.eq("active", true).gt("starts_at", now).or(notEnded);
  if (state === "active") {
    request = request.eq("active", true).or(
      [`starts_at.is.null`, `starts_at.lte."${now}"`].flatMap((start) => [`and(${start},ends_at.is.null)`, `and(${start},ends_at.gt."${now}")`]).join(","),
    );
  }
  const { data, count, error } = await request;
  if (error) throw new Error(`listCoupons: ${error.message}`);
  return { rows: await withUses(data), total: count ?? 0 };
}

export async function getCoupon(id: number): Promise<CouponRow | null> {
  const supabase = await createSessionClient();
  const { data } = await supabase.from("coupons").select(COLUMNS).eq("id", id).maybeSingle();
  return data ? (await withUses([data]))[0]! : null;
}
