"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { clientIp } from "@/lib/client-ip";
import { publicEnv } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/admin";
import { clearAccountMarker, createCustomerClient } from "@/lib/supabase/customer";
import { verifyTurnstile } from "@/lib/turnstile";
import { MSG } from "../messages";
import { fieldErrors, forgotPasswordSchema, resetPasswordSchema } from "../schemas";
import type { AuthFormState } from "../types";
import { underLimit } from "./limits";

/**
 * Forgot password (AUTH.md section 5): always the same answer, whether the email exists or
 * not. 3 requests per hour per email and per IP. Staff emails get the same answer but no email
 * (staff resets go through a System Admin). The email comes from Supabase Auth's SMTP (Brevo)
 * with the shared recovery template; its link opens /reset-password with the token hash.
 */
export async function requestPasswordReset(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = forgotPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };
  const { email, turnstileToken } = parsed.data;

  const ipRaw = await clientIp();
  if (!(await verifyTurnstile(turnstileToken, ipRaw))) return { error: MSG.robot };
  const [ipOk, emailOk] = await Promise.all([
    underLimit("reset_ip", ipRaw ?? "unknown"),
    underLimit("reset_email", email),
  ]);
  if (!ipOk || !emailOk) return { error: MSG.tooMany };

  const service = createServiceClient();
  const { data: isStaff, error: staffError } = await service.rpc("is_staff_login", { p_email: email });
  if (staffError) return { error: MSG.generic };
  if (isStaff) return { done: MSG.resetSent };

  // The service client uses the plain (non-PKCE) flow, like the staff emails: the link carries
  // a token hash that works in any browser, not only the one that asked.
  const redirectTo = `${publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")}/reset-password`;
  const { error } = await service.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) {
    console.error("[forgot-password]", error.code ?? error.message);
    return { error: MSG.emailBusy };
  }
  return { done: MSG.resetSent };
}

/** Lets a person retry the password after the one-time token was used (weak password). */
const RECOVERY_COOKIE = "tt-recovery";

/**
 * Reset password (AUTH.md section 5). The token is used only here, on submit, never on page
 * load (mail scanners open links). After the new password is saved every session of the
 * account is signed out, and the person logs in again.
 */
export async function completePasswordReset(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fields = fieldErrors(parsed.error);
    return fields.tokenHash ? { error: MSG.linkExpired, expired: true } : { fields };
  }
  const { tokenHash, password } = parsed.data;
  const store = await cookies();
  const supabase = await createCustomerClient("s");

  // First try: use the token. A retry after a refused password reuses the recovery session.
  let userId: string | null = null;
  const retry = store.get(RECOVERY_COOKIE)?.value;
  if (retry) {
    const { data } = await supabase.auth.getClaims();
    if (data?.claims?.sub === retry) userId = retry;
  }
  if (!userId) {
    const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" });
    if (error || !data.user) return { error: MSG.linkExpired, expired: true };
    userId = data.user.id;
  }

  const { data: isStaff } = await createServiceClient().rpc("is_staff_login", { p_user_id: userId });
  if (isStaff !== false) {
    await supabase.auth.signOut({ scope: "local" });
    store.delete(RECOVERY_COOKIE);
    return { error: MSG.linkExpired, expired: true };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    store.set(RECOVERY_COOKIE, userId, { httpOnly: true, sameSite: "lax", path: "/reset-password", maxAge: 15 * 60, secure: process.env.NODE_ENV === "production" });
    if (error.code === "weak_password") return { fields: { password: MSG.weakPassword } };
    if (error.code === "same_password") return { fields: { password: MSG.samePassword } };
    return { error: MSG.generic };
  }

  store.delete(RECOVERY_COOKIE);
  await supabase.auth.signOut({ scope: "global" });
  await clearAccountMarker();
  redirect("/login?reset=1");
}
