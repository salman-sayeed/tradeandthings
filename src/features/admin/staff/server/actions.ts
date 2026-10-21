"use server";

import { adminUrl } from "@/lib/app-mode";
import { createServiceClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import { createSessionClient } from "@/lib/supabase/server";
import type { FormResult } from "../../components/useActionForm";
import { firstIssue } from "../../form-fields";
import { dbErrorMessage, refreshAfterSave } from "../../server/save";
import { requireStaff } from "../../server/session";
import { inviteSchema, staffActiveSchema, staffIdSchema } from "../schemas";

// Staff actions, System Admin only (docs/ADMIN.md 4.12). The database checks the role and 2FA
// again; staff and staff_roles have audit triggers, and the functions write their own entries.
// The service client is used ONLY to create the invited Auth user (Auth's admin API).

const ERRORS: Record<string, string> = {
  staff_not_found: "Unknown staff member.",
  cannot_reset_self: "Another System Admin has to reset your own two-factor.",
  system_admin_protected: "A System Admin cannot be deactivated.",
};

const fields = (formData: FormData) => Object.fromEntries(formData);
// Email links always open the admin address, whichever host sent them (SPEC section 4). The
// templates (supabase/templates) build the link from it; Supabase Auth must allow this URL.
const emailLinkTarget = () => adminUrl("/admin/login/set-password");

/** Creates the Auth user, emails them a link to set a password, and makes them an Admin. */
export async function inviteAdmin(_prev: FormResult, formData: FormData): Promise<FormResult> {
  const me = await requireStaff("system_admin");
  const parsed = inviteSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const { email, fullName } = parsed.data;

  const service = createServiceClient();
  const { data, error } = await service.auth.admin.inviteUserByEmail(email, { data: { full_name: fullName }, redirectTo: emailLinkTarget() });
  if (error || !data.user) {
    return { error: error?.code === "email_exists" ? "That email already has an account. Ask the developers." : "Could not send the invite. Try again." };
  }

  const supabase = await createSessionClient();
  const staff = await supabase.from("staff").insert({ user_id: data.user.id, full_name: fullName, email });
  const role = staff.error ? staff : await supabase.from("staff_roles").insert({ user_id: data.user.id, role_code: "admin", granted_by: me.userId });
  if (role.error) {
    // No half-made accounts: without a staff row the Auth user could never get in anyway.
    if (staff.error) await service.auth.admin.deleteUser(data.user.id);
    return { error: dbErrorMessage(role.error, ERRORS, "The invite was sent but the staff record failed. Try again.") };
  }
  await supabase.rpc("record_staff_email", { p_user_id: data.user.id, p_kind: "invite" });
  refreshAfterSave();
  return { error: null, done: `Invite sent to ${email}.` };
}

/** Emails a link to set a new password (the login page has no "forgot password", ADMIN.md 2). */
export async function sendPasswordReset(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff("system_admin");
  const parsed = staffIdSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: ERRORS.staff_not_found! };
  const supabase = await createSessionClient();
  const { data: person } = await supabase.from("staff").select("email").eq("user_id", parsed.data.userId).maybeSingle();
  if (!person) return { error: ERRORS.staff_not_found! };
  // A client without cookies, so the link is not tied to this browser (no PKCE code verifier).
  // The email links to /admin/login/set-password (supabase/templates/recovery.html).
  const { error } = await createPublicClient().auth.resetPasswordForEmail(person.email, { redirectTo: emailLinkTarget() });
  if (error) return { error: "Could not send the reset link. Try again in a minute." };
  await supabase.rpc("record_staff_email", { p_user_id: parsed.data.userId, p_kind: "password_reset" });
  return { error: null, done: `Reset link sent to ${person.email}.` };
}

/** Deactivating also ends their sessions; reactivating lets them log in again. */
export async function setStaffActive(_prev: FormResult, formData: FormData): Promise<FormResult> {
  const me = await requireStaff("system_admin");
  const parsed = staffActiveSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: ERRORS.staff_not_found! };
  const { userId, active } = parsed.data;
  if (userId === me.userId) return { error: "You cannot deactivate yourself." };
  const supabase = await createSessionClient();
  const { error } = await supabase.from("staff").update({ active }).eq("user_id", userId);
  if (error) return { error: dbErrorMessage(error, ERRORS, "Could not change their access.") };
  if (!active) await supabase.rpc("log_out_staff", { p_user_id: userId });
  refreshAfterSave();
  return { error: null, done: active ? "Reactivated." : "Deactivated and logged out." };
}

/** Lost phone: removes their authenticator; their next login enrols a new one. */
export async function resetStaffTwoFactor(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff("system_admin");
  const parsed = staffIdSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: ERRORS.staff_not_found! };
  const supabase = await createSessionClient();
  const { error } = await supabase.rpc("reset_staff_mfa", { p_user_id: parsed.data.userId });
  if (error) return { error: dbErrorMessage(error, ERRORS, "Could not reset two-factor.") };
  refreshAfterSave();
  return { error: null, done: "Two-factor reset. They set up a new authenticator at their next login." };
}

/** Ends every session of one person; they must log in again (with 2FA) on their next click. */
export async function logOutStaff(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff("system_admin");
  const parsed = staffIdSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: ERRORS.staff_not_found! };
  const supabase = await createSessionClient();
  const { error } = await supabase.rpc("log_out_staff", { p_user_id: parsed.data.userId });
  if (error) return { error: dbErrorMessage(error, ERRORS, "Could not log them out. Try again.") };
  return { error: null, done: "Logged out." };
}

/** Ends the sessions of every staff member except the System Admin who presses it. */
export async function logOutAllStaff(_prev: FormResult, _formData: FormData): Promise<FormResult> {
  await requireStaff("system_admin");
  const supabase = await createSessionClient();
  const { data, error } = await supabase.rpc("log_out_all_staff");
  if (error) return { error: "Could not log staff out. Try again." };
  return { error: null, done: `Logged out ${data} staff member${data === 1 ? "" : "s"}.` };
}
