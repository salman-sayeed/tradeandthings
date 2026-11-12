"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { MSG } from "@/features/auth/messages";
import { fieldErrors } from "@/features/auth/schemas";
import { getCustomer } from "@/features/auth/server/session";
import { createCustomerClient } from "@/lib/supabase/customer";
import { addressSchema, MAX_ADDRESSES } from "../schemas";
import type { AccountFormState } from "../types";

// Saved addresses (ACCOUNT.md section 6). RLS keeps every call to the customer's own rows; the
// database also enforces the limit of 2, unique names, one default and the area's district.

const LIMIT = `You can save up to ${MAX_ADDRESSES} addresses. Delete or edit one.`;
const idSchema = z.coerce.number().int().positive();

export async function saveAddress(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const customer = await getCustomer();
  if (!customer) return { error: "Your session has ended. Please log in again." };
  const parsed = addressSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };
  const a = parsed.data;
  const row = {
    label: a.label,
    full_name: a.fullName,
    phone: a.phone,
    district_id: a.districtId,
    area_id: a.areaId,
    address: a.address ?? null,
    ...(a.isDefault ? { is_default: true } : {}),
  };
  const supabase = await createCustomerClient();
  const { error } = a.id
    ? await supabase.from("customer_addresses").update(row).eq("id", a.id)
    : await supabase.from("customer_addresses").insert({ ...row, user_id: customer.userId });
  if (error) return addressError(error);
  revalidatePath("/account", "layout");
  return { done: "Address saved" };
}

export async function deleteAddress(id: number): Promise<{ ok: boolean }> {
  const parsed = idSchema.safeParse(id);
  if (!parsed.success || !(await getCustomer())) return { ok: false };
  const supabase = await createCustomerClient();
  const { error } = await supabase.from("customer_addresses").delete().eq("id", parsed.data);
  if (error) console.error("[deleteAddress]", error.message);
  revalidatePath("/account", "layout");
  return { ok: !error };
}

export async function setDefaultAddress(id: number): Promise<{ ok: boolean }> {
  const parsed = idSchema.safeParse(id);
  if (!parsed.success || !(await getCustomer())) return { ok: false };
  const supabase = await createCustomerClient();
  const { error } = await supabase.from("customer_addresses").update({ is_default: true }).eq("id", parsed.data);
  if (error) console.error("[setDefaultAddress]", error.message);
  revalidatePath("/account", "layout");
  return { ok: !error };
}

function addressError(error: { message: string; code?: string }): AccountFormState {
  if (error.message.includes("address_limit")) return { error: LIMIT };
  if (error.message.includes("invalid_area")) return { fields: { areaId: "Choose your area or thana" } };
  if (error.message.includes("invalid_phone")) return { fields: { phone: "Enter a valid mobile number, for example 01712345678" } };
  if (error.code === "23505") return { fields: { label: "You already have an address with this name." } };
  console.error("[saveAddress]", error.message);
  return { error: MSG.generic };
}
