"use server";

import { revalidatePath } from "next/cache";
import { expireShopTags } from "@/lib/shop-cache";
import { createSessionClient } from "@/lib/supabase/server";
import { requireStaff } from "../../server/session";
import { adjustmentFor, adjustSchema, newConsignmentSchema, reasonFor, type ActionState, type NewConsignment } from "../schemas";

// Stock writes (docs/ADMIN.md 4.7). Stock changes ONLY through adjust_stock, which checks the
// role and 2FA again, writes the movement (who, when, reason) and keeps products.in_stock right.
// Consignments have an audit trigger.

const ERRORS: Record<string, string> = {
  out_of_stock: "There is not that much stock to remove.",
  reason_required: "Give a reason.",
  consignment_required: "Stock in needs a consignment.",
  invalid_type: "That kind of change is not allowed here.",
  variant_not_found: "That size no longer exists.",
  not_authorized: "Your session has no permission for this. Log in again.",
};

function errorMessage(message: string, code: string | undefined): string {
  if (code === "23505" && message.includes("consignments_number_key")) return "A consignment with that number already exists. Pick it from the list.";
  const key = Object.keys(ERRORS).find((k) => message.startsWith(k));
  return key ? ERRORS[key]! : "Could not save. Check the fields and try again.";
}

const firstIssue = (issues: { message: string }[]) => issues[0]?.message ?? "Check the fields and try again.";

async function insertConsignment(input: NewConsignment, userId: string) {
  const supabase = await createSessionClient();
  return supabase
    .from("consignments")
    .insert({ number: input.number, received_on: input.receivedOn, origin_id: input.originId, note: input.note || null, created_by: userId })
    .select("id")
    .single();
}

function consignmentFields(formData: FormData) {
  return {
    number: formData.get("consignmentNumber"),
    receivedOn: formData.get("consignmentDate"),
    originId: formData.get("consignmentOrigin") ?? "",
    note: formData.get("consignmentNote") ?? "",
  };
}

/** One stock change from the Adjust form. A new consignment is created first when asked for. */
export async function adjustStock(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const staff = await requireStaff();
  const parsed = adjustSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error.issues) };
  const a = parsed.data;

  let consignmentId: number | null = null;
  if (a.kind === "stock_in") {
    if (a.consignment === "new") {
      const c = newConsignmentSchema.safeParse(consignmentFields(formData));
      if (!c.success) return { error: firstIssue(c.error.issues) };
      const created = await insertConsignment(c.data, staff.userId);
      if (created.error) return { error: errorMessage(created.error.message, created.error.code) };
      consignmentId = created.data.id;
    } else {
      consignmentId = Number(a.consignment);
      if (!Number.isInteger(consignmentId) || consignmentId <= 0) return { error: "Stock in needs a consignment." };
    }
  }

  const { type, qtyChange } = adjustmentFor(a.kind, a.direction, a.qty);
  const supabase = await createSessionClient();
  const { data, error } = await supabase.rpc("adjust_stock", {
    p_variant_id: a.variantId,
    p_type: type,
    p_qty_change: qtyChange,
    p_reason: reasonFor(a.kind, a.note),
    p_consignment_id: consignmentId ?? undefined,
  });
  if (error) return { error: errorMessage(error.message, error.code) };

  // The shop's in-stock badges and listings read products.in_stock under this tag.
  expireShopTags(["products"]);
  revalidatePath(`/admin/stock/${a.variantId}`);
  return { error: null, done: `Saved. Stock is now ${data}.` };
}

/** A consignment on its own (the consignments page). */
export async function createConsignment(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const staff = await requireStaff();
  const parsed = newConsignmentSchema.safeParse(consignmentFields(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error.issues) };
  const { error } = await insertConsignment(parsed.data, staff.userId);
  if (error) return { error: errorMessage(error.message, error.code) };
  revalidatePath("/admin/stock/consignments");
  return { error: null, done: `Consignment ${parsed.data.number} added.` };
}
