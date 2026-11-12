"use server";

import { redirect } from "next/navigation";
import { MSG } from "@/features/auth/messages";
import { fieldErrors } from "@/features/auth/schemas";
import { getCustomer } from "@/features/auth/server/session";
import { createServiceClient } from "@/lib/supabase/admin";
import { clearAccountMarker, createCustomerClient } from "@/lib/supabase/customer";
import { deleteAccountSchema } from "../schemas";
import type { AccountFormState } from "../types";
import { checkCurrentPassword } from "./session";

/**
 * Delete my account (ACCOUNT.md section 8, owner Nov 12). Nothing is erased: the profile is
 * marked deleted (with the email kept on it), every session ends, and the login is closed by
 * replacing its email and banning it. The auth user is never deleted (profiles cascade).
 * Registering again with the same phone or email starts a fresh account.
 */
export async function deleteAccount(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const customer = await getCustomer();
  if (!customer) return { error: "Your session has ended. Please log in again." };
  const parsed = deleteAccountSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };

  const check = await checkCurrentPassword(customer, parsed.data.current);
  if (check === "limited") return { error: MSG.tooMany };
  if (check === "wrong") return { fields: { current: "Current password is incorrect." } };

  const service = createServiceClient();
  const { error } = await service.rpc("close_customer_account", { p_user_id: customer.userId });
  if (error) {
    console.error("[close_customer_account]", error.message);
    return { error: MSG.generic };
  }

  // From here the account counts as deleted everywhere (getCustomer, login, register checks).
  const supabase = await createCustomerClient();
  await supabase.auth.signOut({ scope: "global" });
  const { error: authError } = await service.auth.admin.updateUserById(customer.userId, {
    email: `deleted-${customer.userId}@deleted.invalid`,
    email_confirm: true,
    ban_duration: "876000h", // about 100 years: the login never works again
  });
  if (authError) console.error("[deleteAccount] auth update", authError.message);
  await clearAccountMarker();
  redirect("/account-deleted");
}
