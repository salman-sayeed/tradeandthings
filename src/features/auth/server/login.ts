"use server";

import { redirect } from "next/navigation";
import { clientIp } from "@/lib/client-ip";
import { createServiceClient } from "@/lib/supabase/admin";
import { clearAccountMarker, createCustomerClient, setAccountMarker } from "@/lib/supabase/customer";
import { verifyTurnstile } from "@/lib/turnstile";
import { MSG } from "../messages";
import { identifierKey, loginSchema, parseIdentifier, safeNext } from "../schemas";
import type { AuthFormState } from "../types";
import { hitCount, TURNSTILE_AFTER_FAILURES, underLimit } from "./limits";

/**
 * Customer login (AUTH.md section 4): email or phone plus password. Every failure gives the
 * same message. Failures count per identifier and per IP; over the limit the form is locked
 * for 10 minutes, and after 3 failures Turnstile is required. Staff are refused before any
 * session is created (they log in at /admin/login).
 */
export async function logIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: MSG.loginFailed };
  const { identifier, password, remember, next, turnstileToken } = parsed.data;

  const ip = (await clientIp()) ?? "unknown";
  const id = parseIdentifier(identifier);
  const idKey = id ? identifierKey(id) : `x:${identifier.toLowerCase()}`;

  const [idOk, ipOk] = await Promise.all([underLimit("login_id", idKey, false), underLimit("login_ip", ip, false)]);
  if (!idOk || !ipOk) return { error: MSG.tooMany };

  const [idFails, ipFails] = await Promise.all([hitCount("login_id", idKey), hitCount("login_ip", ip)]);
  const needsTurnstile = idFails >= TURNSTILE_AFTER_FAILURES || ipFails >= TURNSTILE_AFTER_FAILURES;
  if (needsTurnstile && !(await verifyTurnstile(turnstileToken, ip === "unknown" ? null : ip))) {
    return { error: MSG.robot, needsTurnstile: true };
  }

  const fail = async (): Promise<AuthFormState> => {
    await Promise.all([underLimit("login_id", idKey), underLimit("login_ip", ip)]);
    return {
      error: MSG.loginFailed,
      needsTurnstile: idFails + 1 >= TURNSTILE_AFTER_FAILURES || ipFails + 1 >= TURNSTILE_AFTER_FAILURES,
    };
  };
  if (!id) return fail();

  const service = createServiceClient();
  let email: string | null = id.kind === "email" ? id.email : null;
  if (id.kind === "phone") {
    const { data } = await service.rpc("customer_login_email", { p_phone: id.phone });
    email = data ?? null;
  }
  if (!email) return fail();
  const { data: isStaff, error: staffError } = await service.rpc("is_staff_login", { p_email: email });
  if (staffError || isStaff) return fail();

  await setAccountMarker(remember);
  const supabase = await createCustomerClient(remember ? "1" : "s");
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    await clearAccountMarker();
    return fail();
  }
  // Only customer logins (an active profile) may stay signed in here.
  const { data: profile } = await supabase.from("profiles").select("user_id").eq("user_id", data.user.id).is("deleted_at", null).maybeSingle();
  if (!profile) {
    await supabase.auth.signOut({ scope: "local" });
    await clearAccountMarker();
    return fail();
  }
  redirect(safeNext(next));
}
