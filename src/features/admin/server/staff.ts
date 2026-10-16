"use server";

import { z } from "zod";
import { createSessionClient } from "@/lib/supabase/server";
import { requireStaff } from "./session";

// Staff actions, System Admin only (docs/ADMIN.md section 4.12). The database checks the role
// and 2FA again (log_out_staff, log_out_all_staff) and writes the audit log.
// The Staff screen that calls these is built in its own task.

export type StaffActionResult = { ok: true; count?: number } | { error: string };

const userIdSchema = z.uuid();

/** Ends every session of one person; they must log in again (with 2FA) on their next click. */
export async function logOutStaff(userId: string): Promise<StaffActionResult> {
  await requireStaff("system_admin");
  const parsed = userIdSchema.safeParse(userId);
  if (!parsed.success) return { error: "Unknown staff member." };
  const supabase = await createSessionClient();
  const { error } = await supabase.rpc("log_out_staff", { p_user_id: parsed.data });
  if (error) return { error: error.message.startsWith("staff_not_found") ? "Unknown staff member." : "Could not log them out. Try again." };
  return { ok: true };
}

/** Ends the sessions of every staff member except the System Admin who presses it. */
export async function logOutAllStaff(): Promise<StaffActionResult> {
  await requireStaff("system_admin");
  const supabase = await createSessionClient();
  const { data, error } = await supabase.rpc("log_out_all_staff");
  if (error) return { error: "Could not log staff out. Try again." };
  return { ok: true, count: data };
}
