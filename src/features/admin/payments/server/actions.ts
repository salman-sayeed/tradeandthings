"use server";

import { createSessionClient } from "@/lib/supabase/server";
import type { FormResult } from "../../components/useActionForm";
import { firstIssue } from "../../form-fields";
import { dbErrorMessage, refreshAfterSave } from "../../server/save";
import { requireStaff } from "../../server/session";
import { paymentMethodSchema } from "../schemas";

// Writes for /admin/payments (docs/ADMIN.md 4.10). payment_methods has an audit trigger.
// No cache tag: checkout and the order page read the methods live. The code and whether a
// method needs a TrxID are fixed (the order flow depends on them).

export async function savePaymentMethod(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = paymentMethodSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const m = parsed.data;
  const supabase = await createSessionClient();
  if (!m.enabled) {
    const { count } = await supabase
      .from("payment_methods")
      .select("code", { count: "exact", head: true })
      .eq("enabled", true)
      .neq("code", m.code);
    if (!count) return { error: "Keep at least one payment method on, or nobody can check out." };
  }
  const { error } = await supabase
    .from("payment_methods")
    .update({ label: m.label, enabled: m.enabled, instructions: m.instructions, sort_order: m.sortOrder })
    .eq("code", m.code);
  if (error) return { error: dbErrorMessage(error, {}, "Could not save the payment method.") };
  refreshAfterSave();
  return { error: null, done: "Saved." };
}
