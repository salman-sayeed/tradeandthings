"use server";

import { redirect } from "next/navigation";
import { clientIp } from "@/lib/client-ip";
import { createServiceClient } from "@/lib/supabase/admin";
import { createCustomerClient, setAccountMarker } from "@/lib/supabase/customer";
import { verifyTurnstile } from "@/lib/turnstile";
import { MSG } from "../messages";
import { fieldErrors, registerSchema, safeNext } from "../schemas";
import type { AuthFormState } from "../types";
import { underLimit } from "./limits";

/**
 * Register (AUTH.md section 5). Public signup stays off in Supabase, so the account is created
 * here with the service role after every check: Zod, honeypot, rate limit per IP, Turnstile,
 * phone not taken. The email is marked confirmed (no verification) and the user is signed in.
 * New logins are always customers: the profile trigger refuses a staff id.
 */
export async function register(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };
  const { fullName, email, phone, password, next, turnstileToken, website } = parsed.data;
  if (website) return { error: MSG.generic };

  const ipRaw = await clientIp();
  const ip = ipRaw ?? "unknown";
  if (!(await underLimit("register_ip", ip))) return { error: MSG.tooMany };
  if (!(await verifyTurnstile(turnstileToken, ipRaw))) return { error: MSG.robot };

  const service = createServiceClient();
  // Any login with this email, Google-only included, is refused before a password account is
  // created next to it (AUTH.md section 7). createUser would also refuse; this does not rely on it.
  const { data: emailTaken, error: emailError } = await service.rpc("auth_email_taken", { p_email: email });
  if (emailError) return { error: MSG.generic };
  if (emailTaken) return { fields: { email: MSG.emailTaken } };
  const { data: phoneTaken, error: phoneError } = await service.rpc("customer_phone_taken", { p_phone: phone });
  if (phoneError) return { error: MSG.generic };
  if (phoneTaken) return { fields: { phone: MSG.phoneTaken } };

  const created = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (created.error || !created.data.user) {
    const code = created.error?.code;
    if (code === "email_exists" || code === "user_already_exists") return { fields: { email: MSG.emailTaken } };
    if (code === "weak_password") return { fields: { password: MSG.weakPassword } };
    console.error("[register] createUser:", code ?? created.error?.message);
    return { error: MSG.generic };
  }
  const userId = created.data.user.id;

  const { error: profileError } = await service.rpc("create_customer_profile", {
    p_user_id: userId,
    p_full_name: fullName,
    p_phone: phone,
  });
  if (profileError) {
    await service.auth.admin.deleteUser(userId);
    if (profileError.message.includes("phone_taken")) return { fields: { phone: MSG.phoneTaken } };
    console.error("[register] profile:", profileError.message);
    return { error: MSG.generic };
  }

  // Remember me is on by default for a new account (AUTH.md assumption).
  await setAccountMarker(true);
  const supabase = await createCustomerClient("1");
  const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
  if (signInError) redirect("/login");
  redirect(safeNext(next));
}
