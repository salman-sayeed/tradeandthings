"use server";

import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/supabase/server";
import type { FormResult } from "../../components/useActionForm";
import { firstIssue } from "../../form-fields";
import { dbErrorMessage, refreshAfterSave } from "../../server/save";
import { requireStaff } from "../../server/session";
import { couponSchema, toggleSchema } from "../schemas";

// Writes for /admin/coupons (docs/ADMIN.md 4.10, CHECKOUT.md 7). coupons has an audit trigger.
// No cache tag: checkout checks coupons live (quote_order). Coupons are disabled, never deleted,
// because orders keep their uses.

const ERRORS = { duplicate: "A coupon with that code already exists." };

export async function saveCoupon(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = couponSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const { id, ...c } = parsed.data;
  const row = {
    code: c.code, type: c.type, value: c.value, max_discount: c.maxDiscount, min_order: c.minOrder,
    starts_at: c.startsAt, ends_at: c.endsAt, usage_limit: c.usageLimit, per_phone_limit: c.perPhoneLimit, active: c.active,
  };
  const supabase = await createSessionClient();
  if (id) {
    const { error } = await supabase.from("coupons").update(row).eq("id", id);
    if (error) return { error: dbErrorMessage(error, ERRORS, "Could not save the coupon.") };
    refreshAfterSave();
    return { error: null, done: "Saved." };
  }
  const { data, error } = await supabase.from("coupons").insert(row).select("id").single();
  if (error || !data) return { error: dbErrorMessage(error, ERRORS, "Could not add the coupon.") };
  refreshAfterSave();
  redirect(`/admin/coupons/${data.id}`);
}

export async function setCouponActive(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = toggleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Unknown coupon." };
  const supabase = await createSessionClient();
  const { error } = await supabase.from("coupons").update({ active: parsed.data.active }).eq("id", parsed.data.id);
  if (error) return { error: dbErrorMessage(error, ERRORS, "Could not change the coupon.") };
  refreshAfterSave();
  return { error: null, done: parsed.data.active ? "Enabled." : "Disabled." };
}
