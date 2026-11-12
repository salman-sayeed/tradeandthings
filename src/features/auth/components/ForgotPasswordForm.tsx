"use client";

import { Mail } from "lucide-react";
import { Turnstile } from "@/components/ui/Turnstile";
import { forgotPasswordSchema } from "../schemas";
import type { AuthFormState } from "../types";
import { AuthField } from "./AuthField";
import { FormAlert } from "./FormAlert";
import { SubmitButton } from "./SubmitButton";
import { useAuthForm } from "./useAuthForm";
import { MSG } from "../messages";

type Props = {
  action: (prev: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  turnstileSiteKey: string | null;
};

/** /forgot-password (AUTH.md section 5): email only, always the same answer. */
export function ForgotPasswordForm({ action, turnstileSiteKey }: Props) {
  const form = useAuthForm(action, forgotPasswordSchema.pick({ email: true }));

  if (form.state.done) return <FormAlert tone="success">{form.state.done}</FormAlert>;
  return (
    <form onSubmit={form.onSubmit} noValidate className="flex flex-col gap-3">
      {form.state.error ? <FormAlert tone="error">{form.state.error}</FormAlert> : null}
      <AuthField id="forgot-email" name="email" type="email" label="Email" placeholder="Email" icon={Mail}
        autoComplete="email" required error={form.errors.email} />
      {turnstileSiteKey ? <Turnstile key={form.attempt} siteKey={turnstileSiteKey} onToken={form.onToken} /> : (
        <FormAlert tone="error">{MSG.botCheckMissing}</FormAlert>
      )}
      <SubmitButton pending={form.pending} disabled={!form.token}>
        Send reset link
      </SubmitButton>
    </form>
  );
}
