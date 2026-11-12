"use client";

import { Mail, Phone, User } from "lucide-react";
import Link from "next/link";
import { Turnstile } from "@/components/ui/Turnstile";
import { registerSchema } from "../schemas";
import type { AuthFormState } from "../types";
import { AuthField } from "./AuthField";
import { FormAlert } from "./FormAlert";
import { PasswordInput } from "./PasswordInput";
import { SubmitButton } from "./SubmitButton";
import { useAuthForm } from "./useAuthForm";
import { MSG } from "../messages";

type Props = {
  action: (prev: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  turnstileSiteKey: string | null;
  next?: string;
  /** WhatsApp link for the "phone already used" message (config/site.ts) */
  whatsappHref: string;
};

/** /register (AUTH.md section 5): name, email, phone, password twice, invisible Turnstile. */
export function RegisterForm({ action, turnstileSiteKey, next, whatsappHref }: Props) {
  const form = useAuthForm(action, registerSchema);
  const phoneTaken = form.errors.phone?.includes("WhatsApp");

  return (
    <form onSubmit={form.onSubmit} noValidate className="flex flex-col gap-3">
      {form.state.error ? <FormAlert tone="error">{form.state.error}</FormAlert> : null}
      <AuthField id="register-name" name="fullName" label="Full name" placeholder="Full Name" icon={User}
        autoComplete="name" required maxLength={80} error={form.errors.fullName} />
      <AuthField id="register-email" name="email" type="email" label="Email" placeholder="Email" icon={Mail}
        autoComplete="email" required error={form.errors.email} />
      <AuthField id="register-phone" name="phone" type="tel" inputMode="tel" label="Phone number"
        placeholder="Phone Number" icon={Phone} autoComplete="tel" required error={form.errors.phone} />
      {phoneTaken ? (
        <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="-mt-2 text-sm text-accent-text hover:underline">
          Contact us on WhatsApp
        </a>
      ) : null}
      <PasswordInput id="register-password" name="password" label="Password" placeholder="Password"
        autoComplete="new-password" hint="8 to 32 characters" error={form.errors.password} />
      <PasswordInput id="register-confirm" name="confirm" label="Confirm password" placeholder="Confirm Password"
        autoComplete="new-password" error={form.errors.confirm} />
      {/* Honeypot: hidden from people, bots fill it in. */}
      <div aria-hidden className="absolute -left-[9999px] size-px overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <p className="text-sm text-text-muted">
        By registering you agree to our{" "}
        <Link href="/terms" target="_blank" className="text-accent-text hover:underline">Terms</Link> and{" "}
        <Link href="/privacy" target="_blank" className="text-accent-text hover:underline">Privacy Policy</Link>
      </p>
      {turnstileSiteKey ? <Turnstile key={form.attempt} siteKey={turnstileSiteKey} onToken={form.onToken} /> : (
        <FormAlert tone="error">{MSG.botCheckMissing}</FormAlert>
      )}
      <SubmitButton pending={form.pending} disabled={!form.token}>
        Register Account
      </SubmitButton>
    </form>
  );
}
