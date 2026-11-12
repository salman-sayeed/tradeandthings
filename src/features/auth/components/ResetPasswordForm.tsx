"use client";

import Link from "next/link";
import { resetPasswordSchema } from "../schemas";
import type { AuthFormState } from "../types";
import { FormAlert } from "./FormAlert";
import { PasswordInput } from "./PasswordInput";
import { SubmitButton } from "./SubmitButton";
import { useAuthForm } from "./useAuthForm";

type Props = {
  action: (prev: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  /** From the email link; null when the link is incomplete (shown as expired). */
  tokenHash: string | null;
};

/** /reset-password (AUTH.md section 5): new password twice. The token is used on submit. */
export function ResetPasswordForm({ action, tokenHash }: Props) {
  const form = useAuthForm(action, resetPasswordSchema);

  if (!tokenHash || form.state.expired) {
    return (
      <div className="flex flex-col gap-3">
        <FormAlert tone="error">This link has expired</FormAlert>
        <Link
          href="/forgot-password"
          className="flex min-h-11 items-center justify-center rounded-sm bg-accent px-4 py-2 font-semibold text-on-accent hover:bg-primary"
        >
          Request a new link
        </Link>
      </div>
    );
  }
  return (
    <form onSubmit={form.onSubmit} noValidate className="flex flex-col gap-3">
      {form.state.error ? <FormAlert tone="error">{form.state.error}</FormAlert> : null}
      <input type="hidden" name="tokenHash" value={tokenHash} />
      <PasswordInput id="reset-password" name="password" label="New password" placeholder="New password"
        autoComplete="new-password" hint="8 to 32 characters" error={form.errors.password} />
      <PasswordInput id="reset-confirm" name="confirm" label="Confirm new password" placeholder="Confirm new password"
        autoComplete="new-password" error={form.errors.confirm} />
      <SubmitButton pending={form.pending}>Update password</SubmitButton>
    </form>
  );
}
