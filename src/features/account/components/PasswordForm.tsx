"use client";

import { FormAlert } from "@/features/auth/components/FormAlert";
import { PasswordInput } from "@/features/auth/components/PasswordInput";
import { SubmitButton } from "@/features/auth/components/SubmitButton";
import { useAuthForm } from "@/features/auth/components/useAuthForm";
import { passwordChangeSchema } from "../schemas";
import type { AccountFormState } from "../types";

type Props = { action: (prev: AccountFormState, formData: FormData) => Promise<AccountFormState> };

/** Change password (ACCOUNT.md section 5): current, then the new one twice. */
export function PasswordForm({ action }: Props) {
  const form = useAuthForm(action, passwordChangeSchema);
  const done = !!form.state.done && !form.pending;
  return (
    <form key={done ? "done" : "form"} onSubmit={form.onSubmit} noValidate className="flex flex-col gap-3">
      {form.state.error ? <FormAlert tone="error">{form.state.error}</FormAlert> : null}
      {done ? <FormAlert tone="success">Password updated. Other devices have been logged out.</FormAlert> : null}
      <PasswordInput id="pw-current" name="current" label="Current password" placeholder="Current password"
        autoComplete="current-password" error={form.errors.current} />
      <PasswordInput id="pw-new" name="password" label="New password" placeholder="New password"
        autoComplete="new-password" hint="8 to 32 characters" error={form.errors.password} />
      <PasswordInput id="pw-confirm" name="confirm" label="Confirm new password" placeholder="Confirm new password"
        autoComplete="new-password" error={form.errors.confirm} />
      <SubmitButton pending={form.pending}>Update password</SubmitButton>
    </form>
  );
}
