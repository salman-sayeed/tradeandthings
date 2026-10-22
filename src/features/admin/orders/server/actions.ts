"use server";

import { revalidatePath } from "next/cache";
import { expireShopTags } from "@/lib/shop-cache";
import { createSessionClient } from "@/lib/supabase/server";
import { requireStaff } from "../../server/session";
import { bulkStatusSchema, orderNoteSchema, recordPaymentSchema, returnLines, reviewPaymentSchema, statusChangeSchema } from "../schemas";
import { statusLabel } from "../status";

// Order writes (docs/ADMIN.md 4.3). Status and payments change ONLY through the database
// functions (set_order_status, review_payment, record_payment), which check role and 2FA,
// write the history and the audit log, and restore stock. The note is the one direct write.

type Result = { error: string | null; done?: string };

const ERRORS: Record<string, string> = {
  invalid_transition: "The order changed in the meantime. Reload the page.",
  order_not_found: "That order no longer exists.",
  courier_required: "Enter the courier name.",
  reason_required: "Give a reason.",
  payment_not_pending: "That payment was already reviewed. Reload the page.",
  invalid_amount: "The amount must be more than 0 and not more than what is due.",
  invalid_return_outcome: "Choose Restock or Damaged for each line.",
  not_authorized: "Your session has no permission for this. Log in again.",
};

function errorMessage(message: string): string {
  const key = Object.keys(ERRORS).find((k) => message.startsWith(k));
  return key ? ERRORS[key]! : "Could not save. Reload the page and try again.";
}

const firstIssue = (issues: { message: string }[]) => issues[0]?.message ?? "Check the fields and try again.";

/** Detail, list, dashboard and customer pages all show order state: refresh every admin page. */
const refresh = () => revalidatePath("/admin", "layout");

export async function changeOrderStatus(_prev: Result, formData: FormData): Promise<Result> {
  await requireStaff();
  const parsed = statusChangeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error.issues) };
  const s = parsed.data;
  const supabase = await createSessionClient();
  const { error } = await supabase.rpc("set_order_status", {
    p_order_id: s.orderId,
    p_status: s.status,
    p_note: s.note || undefined,
    p_courier: s.status === "shipped"
      ? { courier_name: s.courierName, tracking_number: s.trackingNumber, tracking_url: s.trackingUrl }
      : undefined,
    p_return_lines: s.status === "returned" ? returnLines(formData) : undefined,
  });
  if (error) return { error: errorMessage(error.message) };
  // Cancels and returns put stock back, which changes in-stock badges in the shop.
  if (s.status === "cancelled" || s.status === "returned") expireShopTags(["products"]);
  refresh();
  return { error: null, done: `Order is now ${statusLabel(s.status)}.` };
}

/**
 * Confirm, Mark packed or Cancel the ticked orders of one list page (ADMIN-UI.md 3.5). Each one
 * goes through set_order_status like a single click; orders that changed meanwhile are skipped
 * and named.
 */
export async function bulkOrderStatus(_prev: Result, formData: FormData): Promise<Result> {
  await requireStaff();
  const parsed = bulkStatusSchema.safeParse({ ids: formData.getAll("ids"), op: formData.get("op"), reason: formData.get("reason") ?? "" });
  if (!parsed.success) return { error: firstIssue(parsed.error.issues) };
  const { ids, op, reason } = parsed.data;
  const supabase = await createSessionClient();
  const skipped: number[] = [];
  for (const id of ids) {
    const { error } = await supabase.rpc("set_order_status", { p_order_id: id, p_status: op, p_note: reason || undefined });
    if (error) skipped.push(id);
  }
  if (op === "cancelled" && skipped.length < ids.length) expireShopTags(["products"]);
  refresh();
  const done = ids.length - skipped.length;
  const verb = { confirmed: "confirmed", packed: "marked packed", cancelled: "cancelled" }[op];
  if (!skipped.length) return { error: null, done: `${done} order${done === 1 ? "" : "s"} ${verb}.` };
  const { data } = await supabase.from("orders").select("order_number").in("id", skipped);
  const names = (data ?? []).map((o) => o.order_number).join(", ");
  if (!done) return { error: `Nothing changed: ${names} changed in the meantime or cannot move this way.` };
  return { error: null, done: `${done} ${verb} · ${skipped.length} skipped: ${names} changed in the meantime.` };
}

export async function reviewOrderPayment(_prev: Result, formData: FormData): Promise<Result> {
  await requireStaff();
  const parsed = reviewPaymentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error.issues) };
  const supabase = await createSessionClient();
  const { error } = await supabase.rpc("review_payment", {
    p_payment_id: parsed.data.paymentId,
    p_approve: parsed.data.decision === "approve",
    p_note: parsed.data.note || undefined,
  });
  if (error) return { error: errorMessage(error.message) };
  refresh();
  return { error: null, done: parsed.data.decision === "approve" ? "Payment marked paid." : "Payment rejected." };
}

export async function recordOrderPayment(_prev: Result, formData: FormData): Promise<Result> {
  await requireStaff();
  const parsed = recordPaymentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error.issues) };
  const p = parsed.data;
  const supabase = await createSessionClient();
  const { error } = await supabase.rpc("record_payment", {
    p_order_id: p.orderId,
    p_method: p.method,
    p_amount: p.amount,
    p_reference: p.reference || undefined,
    p_note: p.note || undefined,
  });
  if (error) return { error: errorMessage(error.message) };
  refresh();
  return { error: null, done: "Payment recorded." };
}

/** Internal note, never shown to the customer (audited by a trigger). */
export async function saveOrderNote(_prev: Result, formData: FormData): Promise<Result> {
  await requireStaff();
  const parsed = orderNoteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error.issues) };
  const supabase = await createSessionClient();
  const { error } = await supabase
    .from("orders")
    .update({ admin_note: parsed.data.note || null })
    .eq("id", parsed.data.orderId);
  if (error) return { error: "Could not save the note. Try again." };
  refresh();
  return { error: null, done: "Note saved." };
}
