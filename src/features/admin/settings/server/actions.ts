"use server";

import { createSessionClient } from "@/lib/supabase/server";
import type { FormResult } from "../../components/useActionForm";
import { firstIssue } from "../../form-fields";
import { dbErrorMessage, refreshAfterSave } from "../../server/save";
import { requireStaff } from "../../server/session";
import { fieldName, SETTINGS, settingsSchema } from "../schemas";
import { getSellingSettings } from "./queries";

// Writes for /admin/settings (docs/ADMIN.md 4.10). settings has an audit trigger, so only rows
// whose value changed are written. The low-stock threshold and quantity limit show in the shop:
// expire `products`.

export async function saveSellingSettings(_prev: FormResult, formData: FormData): Promise<FormResult> {
  const staff = await requireStaff();
  const parsed = settingsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const current = await getSellingSettings();
  const changed = SETTINGS.map((s) => ({ key: s.key, value: parsed.data[fieldName(s.key)] as number | boolean }))
    .filter((s) => current[s.key] !== s.value);
  if (!changed.length) return { error: null, done: "Nothing changed." };

  const supabase = await createSessionClient();
  for (const s of changed) {
    const { error } = await supabase.from("settings").update({ value: s.value, updated_by: staff.userId }).eq("key", s.key);
    if (error) return { error: dbErrorMessage(error, {}, "Could not save the settings.") };
  }
  refreshAfterSave(["products"]);
  return { error: null, done: `Saved ${changed.length} setting${changed.length === 1 ? "" : "s"}.` };
}
