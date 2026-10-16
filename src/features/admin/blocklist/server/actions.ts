"use server";

import { revalidatePath } from "next/cache";
import { createSessionClient } from "@/lib/supabase/server";
import { requireStaff } from "../../server/session";
import { blockSchema, unblockSchema } from "../schemas";

// Blocklist writes (docs/ADMIN.md 4.3 and 4.5). place_order refuses blocked phones and IPs.
// blocked_contacts has an audit trigger.

type Result = { error: string | null; done?: string };

// The order and customer screens show block state too; refresh every admin page.
const refresh = () => revalidatePath("/admin", "layout");

export async function blockContact(_prev: Result, formData: FormData): Promise<Result> {
  const staff = await requireStaff();
  const parsed = blockSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the fields." };
  const supabase = await createSessionClient();
  const { error } = await supabase
    .from("blocked_contacts")
    .insert({ kind: parsed.data.kind, value: parsed.data.value, reason: parsed.data.reason, created_by: staff.userId });
  if (error) return { error: error.code === "23505" ? "That is already blocked." : "Could not block. Try again." };
  refresh();
  return { error: null, done: `Blocked ${parsed.data.value}.` };
}

export async function unblockContact(_prev: Result, formData: FormData): Promise<Result> {
  await requireStaff();
  const parsed = unblockSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Unknown entry." };
  const supabase = await createSessionClient();
  const { error } = await supabase.from("blocked_contacts").delete().eq("id", parsed.data.id);
  if (error) return { error: "Could not unblock. Try again." };
  refresh();
  return { error: null, done: "Unblocked." };
}
