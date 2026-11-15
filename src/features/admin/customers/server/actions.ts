"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSessionClient } from "@/lib/supabase/server";
import { requireStaff } from "../../server/session";
import { releasePhoneSchema } from "../schemas";

// Customer writes (docs/ADMIN.md 4.4): the staff note is the only one (audited by a trigger).
// Block and unblock live in the blocklist feature.

const noteSchema = z.object({ customerId: z.coerce.number().int().positive(), note: z.string().trim().max(2000).catch("") });

export async function saveCustomerNote(_prev: { error: string | null }, formData: FormData): Promise<{ error: string | null; done?: string }> {
  await requireStaff();
  const parsed = noteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Unknown customer." };
  const supabase = await createSessionClient();
  const { error } = await supabase.from("customers").update({ note: parsed.data.note || null }).eq("id", parsed.data.customerId);
  if (error) return { error: "Could not save the note. Try again." };
  revalidatePath("/admin", "layout");
  return { error: null, done: "Note saved." };
}

const reviewSchema = z.object({
  id: z.coerce.number().int().positive(),
  decision: z.enum(["approve", "reject"]),
  note: z.string().trim().max(500).catch(""),
});

/**
 * Approve or reject a customer's phone change after calling the new number (ACCOUNT.md 5).
 * review_phone_change re-checks that the number is free and writes the audit log.
 */
export async function reviewPhoneRequest(_prev: { error: string | null }, formData: FormData): Promise<{ error: string | null; done?: string }> {
  await requireStaff();
  const parsed = reviewSchema.safeParse({ ...Object.fromEntries(formData), decision: formData.get("decision") });
  if (!parsed.success) return { error: "Unknown request." };
  const { id, decision, note } = parsed.data;
  const supabase = await createSessionClient();
  const { error } = await supabase.rpc("review_phone_change", { p_id: id, p_approve: decision === "approve", p_note: note || undefined });
  if (error) {
    if (error.message.includes("reason_required")) return { error: "Write why it is rejected (the customer sees it)." };
    if (error.message.includes("phone_taken")) return { error: "That number is now used by another account. Reject the request." };
    if (error.message.includes("request_not_found")) return { error: "This request was already handled or cancelled." };
    return { error: "Could not save. Try again." };
  }
  revalidatePath("/admin/customers", "layout");
  return { error: null, done: decision === "approve" ? "Phone number changed." : "Request rejected." };
}

/**
 * Release a squatted phone (AUTH.md section 9). System Admin only, after calling the number and
 * confirming its real owner. release_phone checks the role and 2FA again, clears the phone, flags
 * phone_required, cancels the account's open phone request and writes the audit log.
 */
export async function releasePhone(_prev: { error: string | null }, formData: FormData): Promise<{ error: string | null; done?: string }> {
  await requireStaff("system_admin");
  const parsed = releasePhoneSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Unknown account." };
  const supabase = await createSessionClient();
  const { data, error } = await supabase.rpc("release_phone", { p_user_id: parsed.data.userId, p_reason: parsed.data.reason });
  if (error) {
    if (error.message.includes("reason_required")) return { error: "Write why the number is released (at least 5 characters)." };
    if (error.message.includes("no_phone")) return { error: "This account has no phone to release." };
    if (error.message.includes("account_not_found")) return { error: "This account no longer exists or was deleted." };
    if (error.message.includes("not_authorized")) return { error: "Only a System Admin can release a phone." };
    return { error: "Could not release the phone. Try again." };
  }
  revalidatePath("/admin/customers", "layout");
  return { error: null, done: `${data} released. The customer must add a phone at their next visit.` };
}
