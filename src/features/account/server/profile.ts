"use server";

import { revalidatePath } from "next/cache";
import { MSG } from "@/features/auth/messages";
import { fieldErrors } from "@/features/auth/schemas";
import { getCustomer } from "@/features/auth/server/session";
import { createCustomerClient } from "@/lib/supabase/customer";
import { nameSchema, passwordChangeSchema, phoneRequestSchema } from "../schemas";
import type { AccountFormState } from "../types";
import { checkCurrentPassword } from "./session";

// /account/profile actions (ACCOUNT.md section 5). The user id always comes from the session.
// The email cannot be changed (owner); the phone changes only after staff verify it by call.

const SIGNED_OUT = "Your session has ended. Please log in again.";

export async function updateName(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const customer = await getCustomer();
  if (!customer) return { error: SIGNED_OUT };
  const parsed = nameSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };
  const supabase = await createCustomerClient();
  const { error } = await supabase.from("profiles").update({ full_name: parsed.data.fullName }).eq("user_id", customer.userId);
  if (error) {
    console.error("[updateName]", error.message);
    return { error: MSG.generic };
  }
  revalidatePath("/account", "layout");
  return { done: "Saved" };
}

export async function requestPhoneChange(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const customer = await getCustomer();
  if (!customer) return { error: SIGNED_OUT };
  const parsed = phoneRequestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };
  const supabase = await createCustomerClient();
  const { error } = await supabase.rpc("request_phone_change", { p_phone: parsed.data.phone });
  if (error) {
    switch (error.message) {
      case "phone_taken":
        return { fields: { phone: MSG.phoneTaken } };
      case "same_phone":
        return { fields: { phone: "This is already your phone number." } };
      case "invalid_phone":
        return { fields: { phone: "Enter a valid mobile number, for example 01712345678" } };
      case "request_pending":
        return { error: "You already have a request waiting. Cancel it to send another." };
      default:
        console.error("[request_phone_change]", error.message);
        return { error: MSG.generic };
    }
  }
  revalidatePath("/account", "layout");
  return { done: "Request sent" };
}

export async function cancelPhoneChange(): Promise<void> {
  const customer = await getCustomer();
  if (!customer) return;
  const supabase = await createCustomerClient();
  const { error } = await supabase.rpc("cancel_phone_change");
  if (error) console.error("[cancel_phone_change]", error.message);
  revalidatePath("/account", "layout");
}

/**
 * Current password, then the new one. Other sessions of the account are signed out; this
 * browser stays signed in.
 */
export async function changePassword(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const customer = await getCustomer();
  if (!customer) return { error: SIGNED_OUT };
  const parsed = passwordChangeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };

  const check = await checkCurrentPassword(customer, parsed.data.current);
  if (check === "limited") return { error: MSG.tooMany };
  if (check === "wrong") return { fields: { current: "Current password is incorrect." } };

  const supabase = await createCustomerClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "weak_password") return { fields: { password: MSG.weakPassword } };
    if (error.code === "same_password") return { fields: { password: MSG.samePassword } };
    console.error("[changePassword]", error.message);
    return { error: MSG.generic };
  }
  await supabase.auth.signOut({ scope: "others" });
  return { done: "Password updated" };
}
