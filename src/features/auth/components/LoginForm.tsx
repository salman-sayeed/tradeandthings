"use client";

import { User } from "lucide-react";
import Link from "next/link";
import { Turnstile } from "@/components/ui/Turnstile";
import { loginSchema } from "../schemas";
import type { AuthFormState } from "../types";
import { AuthField } from "./AuthField";
import { FormAlert } from "./FormAlert";
import { PasswordInput } from "./PasswordInput";
import { SubmitButton } from "./SubmitButton";
import { useAuthForm } from "./useAuthForm";

type Props = {
  action: (prev: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  /** null when Turnstile keys are not set: after 3 failures login then cannot continue */
  turnstileSiteKey: string | null;
  next?: string;
  /** "Password updated" after a reset */
  notice?: string;
  /** A refused Google sign-in (/login?error=…), shown until the first submit */
  initialError?: string;
};

/** /login (AUTH.md section 4): email or phone, password, Remember me, Forgot password link. */
export function LoginForm({ action, turnstileSiteKey, next, notice, initialError }: Props) {
  const form = useAuthForm(action, loginSchema);
  const needsTurnstile = !!form.state.needsTurnstile;

  return (
    <form onSubmit={form.onSubmit} noValidate className="flex flex-col gap-3">
      {form.state.error ? <FormAlert tone="error">{form.state.error}</FormAlert> : null}
      {!form.state.error && initialError && form.attempt === 0 ? <FormAlert tone="error">{initialError}</FormAlert> : null}
      {!form.state.error && !(initialError && form.attempt === 0) && notice ? <FormAlert tone="success">{notice}</FormAlert> : null}
      <AuthField
        id="login-identifier"
        name="identifier"
        label="Email or phone number"
        placeholder="Email or phone number"
        icon={User}
        autoComplete="username"
        required
        error={form.errors.identifier}
      />
      <PasswordInput
        id="login-password"
        name="password"
        label="Password"
        placeholder="Password"
        autoComplete="current-password"
        error={form.errors.password}
      />
      <div className="flex items-center justify-between gap-2 text-sm">
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" name="remember" defaultChecked className="size-4 accent-primary" />
          Remember me
        </label>
        <Link href="/forgot-password" className="text-accent-text hover:underline">
          Forgot password?
        </Link>
      </div>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {needsTurnstile && turnstileSiteKey ? (
        <Turnstile key={form.attempt} siteKey={turnstileSiteKey} onToken={form.onToken} />
      ) : null}
      <SubmitButton pending={form.pending} disabled={needsTurnstile && !form.token}>
        Login
      </SubmitButton>
    </form>
  );
}
