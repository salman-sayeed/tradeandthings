"use client";

import { Phone } from "lucide-react";
import { completePhoneSchema } from "../schemas";
import type { AuthFormState } from "../types";
import { AuthField } from "./AuthField";
import { FormAlert } from "./FormAlert";
import { SubmitButton } from "./SubmitButton";
import { useAuthForm } from "./useAuthForm";

type Props = {
  action: (prev: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  next?: string;
  /** For the squatting message: "contact us on WhatsApp" */
  whatsappHref: string;
};

/** /complete-profile (AUTH.md section 6): one field, Phone number, then Save and continue. */
export function CompletePhoneForm({ action, next, whatsappHref }: Props) {
  const form = useAuthForm(action, completePhoneSchema);
  return (
    <form onSubmit={form.onSubmit} noValidate className="flex flex-col gap-3">
      {form.state.error ? <FormAlert tone="error">{form.state.error}</FormAlert> : null}
      <AuthField
        id="complete-phone"
        name="phone"
        label="Phone number"
        placeholder="Phone number"
        icon={Phone}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        maxLength={20}
        required
        error={form.errors.phone}
      />
      {form.errors.phone?.includes("WhatsApp") ? (
        <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-accent-text hover:underline">
          Contact us on WhatsApp
        </a>
      ) : null}
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <SubmitButton pending={form.pending}>Save and continue</SubmitButton>
    </form>
  );
}
