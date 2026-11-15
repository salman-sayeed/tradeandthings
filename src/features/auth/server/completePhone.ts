"use server";

import { redirect } from "next/navigation";
import { clientIp } from "@/lib/client-ip";
import { createCustomerClient } from "@/lib/supabase/customer";
import { MSG } from "../messages";
import { completePhoneSchema, fieldErrors, safeNext } from "../schemas";
import type { AuthFormState } from "../types";
import { underLimit } from "./limits";
import { getCustomer } from "./session";

/**
 * /complete-profile (AUTH.md section 6): the signed-in customer adds the phone their profile
 * lacks (a new Google user, or released by staff). Same normalisation, uniqueness and squatting
 * message as register, and the register limit per IP (each try counts, so numbers cannot be
 * probed). complete_profile_phone only fills an empty phone; changes go through staff.
 */
export async function completePhone(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = completePhoneSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };
  const customer = await getCustomer();
  if (!customer) redirect("/login?next=/complete-profile");
  if (customer.phone) redirect(safeNext(parsed.data.next));

  const ip = (await clientIp()) ?? "unknown";
  if (!(await underLimit("register_ip", ip))) return { error: MSG.tooMany };

  const supabase = await createCustomerClient();
  const { error } = await supabase.rpc("complete_profile_phone", { p_phone: parsed.data.phone });
  if (error) {
    if (error.message.includes("phone_taken")) return { fields: { phone: MSG.phoneTaken } };
    if (error.message.includes("invalid_phone")) return { fields: { phone: "Enter a valid mobile number, for example 01712345678" } };
    if (!error.message.includes("phone_already_set")) {
      console.error("[complete_profile_phone]", error.message);
      return { error: MSG.generic };
    }
  }
  redirect(safeNext(parsed.data.next));
}
