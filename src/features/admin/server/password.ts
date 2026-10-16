"use server";

import { createSessionClient } from "@/lib/supabase/server";
import type { FormResult } from "../components/useActionForm";
import { firstIssue } from "../form-fields";
import { newPasswordSchema } from "../staff/schemas";
import { requireStaff } from "./session";

// The signed-in person's own password (after an invite or reset link, or any time).

export async function changePassword(_prev: FormResult, formData: FormData): Promise<FormResult> {
  await requireStaff();
  const parsed = newPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const supabase = await createSessionClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "weak_password") return { error: "That password is too weak or appears in known leaks. Choose another." };
    if (error.code === "same_password") return { error: "Choose a password different from the current one." };
    return { error: "Could not set the password. Try again." };
  }
  return { error: null, done: "Password saved." };
}
