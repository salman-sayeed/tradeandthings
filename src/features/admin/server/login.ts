"use server";

import { isIP } from "node:net";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";
import type { FormResult } from "../components/useActionForm";
import { codeSchema, LOGIN_FAILED, loginSchema, type FormState } from "../schemas";
import { emailLinkSchema } from "../staff/schemas";
import { isActiveAdmin, safeNextPath } from "./access";
import { runPasswordStep } from "./login-flow";
import { loadStaff, requirePasswordStep } from "./session";
import { pickTotpFactor } from "./mfa";
import { verifyTurnstile } from "./turnstile";

// Staff login steps (docs/ADMIN.md section 2). These are the only admin actions that run
// before two-factor is done, so they guard themselves instead of calling requireStaff.
// The service client is used ONLY for the two lockout functions granted to the server;
// signing in always uses the visitor's own session client.

/** Client IP. On Vercel x-forwarded-for is set by the platform (not the browser). */
async function clientIp(): Promise<string | null> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? h.get("x-real-ip") ?? "").split(",")[0]?.trim() ?? "";
  return isIP(ip) ? ip : null;
}

async function isLocked(email: string, ip: string | null): Promise<boolean> {
  const { data, error } = await createServiceClient().rpc("staff_login_locked", { p_email: email, p_ip: ip });
  return error ? true : data === true; // fail closed
}

async function recordLogin(email: string, ip: string | null, succeeded: boolean) {
  await createServiceClient().rpc("record_staff_login", { p_email: email, p_ip: ip, p_succeeded: succeeded });
}

const fail = (): FormState => ({ error: LOGIN_FAILED });

const verifyPath = (next: string | undefined) =>
  next ? `/admin/login/verify?next=${encodeURIComponent(safeNextPath(next))}` : "/admin/login/verify";

/** Step 1: email + password + Turnstile. */
export async function logIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail();
  const { email, password, turnstileToken, next } = parsed.data;
  const ip = await clientIp();

  const supabase = await createSessionClient();

  const result = await runPasswordStep({
    isLocked: () => isLocked(email, ip),
    turnstileOk: () => verifyTurnstile(turnstileToken, ip),
    signIn: async () => {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      return error || !data.user ? null : data.user.id;
    },
    isActiveAdmin: async (userId) => isActiveAdmin(await loadStaff(supabase, userId)),
    signOut: async () => {
      await supabase.auth.signOut({ scope: "local" });
    },
    recordFailure: () => recordLogin(email, ip, false),
  });
  if (result !== "ok") return fail();
  redirect(verifyPath(next));
}

/** Step 2: the 6-digit code, for first enrolment and every later login. */
export async function verifyCode(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, staff } = await requirePasswordStep();
  const parsed = codeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Enter the 6-digit code from your authenticator app" };
  const ip = await clientIp();

  if (await isLocked(staff.email, ip)) {
    await supabase.auth.signOut({ scope: "local" });
    redirect("/admin/login");
  }

  const { data: factors } = await supabase.auth.mfa.listFactors();
  const factor = pickTotpFactor(factors?.all ?? []);
  if (!factor) redirect(verifyPath(parsed.data.next));

  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: parsed.data.code });
  if (error) {
    // Wrong codes count as failed logins, so 5 of them sign the person out and lock the email.
    await recordLogin(staff.email, ip, false);
    if (await isLocked(staff.email, ip)) {
      await supabase.auth.signOut({ scope: "local" });
      redirect("/admin/login");
    }
    return { error: "Incorrect code. Try again." };
  }

  await recordLogin(staff.email, ip, true);
  redirect(safeNextPath(parsed.data.next));
}

/**
 * The link in an invite or password reset email (supabase/templates). Runs on a button press,
 * not on page load, because mail scanners open links and would use up the one-time token.
 * Signs the person in at password level; they set up or enter 2FA, then choose a password.
 */
export async function acceptEmailLink(_prev: FormResult, formData: FormData): Promise<FormResult> {
  const parsed = emailLinkSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: LINK_FAILED };
  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.verifyOtp({ token_hash: parsed.data.tokenHash, type: parsed.data.type });
  const staff = data.user ? await loadStaff(supabase, data.user.id) : null;
  if (error || !isActiveAdmin(staff)) {
    await supabase.auth.signOut({ scope: "local" });
    return { error: LINK_FAILED };
  }
  redirect(verifyPath("/admin/password"));
}

const LINK_FAILED = "This link has expired or was already used. Ask a System Admin to send a new one.";

/** Works from any session state, so a half-finished login can be abandoned. */
export async function signOut() {
  const supabase = await createSessionClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/admin/login");
}
