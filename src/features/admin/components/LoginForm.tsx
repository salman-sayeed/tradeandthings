"use client";

import { useActionState, useCallback, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import type { FormState } from "../schemas";
import { Turnstile } from "@/components/ui/Turnstile";

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  turnstileSiteKey: string;
  next?: string;
};

/** /admin/login form: email, password with show/hide, invisible Turnstile. */
export function LoginForm({ action, turnstileSiteKey, next }: Props) {
  const [showPassword, setShowPassword] = useState(false);
  const [token, setToken] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [state, formAction, pending] = useActionState(async (prev: FormState, formData: FormData) => {
    setToken("");
    const result = await action(prev, formData);
    setAttempt((n) => n + 1);
    return result;
  }, { error: null });
  const onToken = useCallback((t: string) => setToken(t), []);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        Email
        <input name="email" type="email" autoComplete="username" required
          className="rounded-sm border border-border px-3 py-2 text-base" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Password
        <span className="flex items-center rounded-sm border border-border">
          <input name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required
            className="min-w-0 flex-1 px-3 py-2 text-base" />
          <button type="button" onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"} className="px-3 py-2 text-text-muted">
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </span>
      </label>
      <input type="hidden" name="turnstileToken" value={token} />
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {/* A new key after every attempt remounts Turnstile: each token works only once. */}
      <Turnstile key={attempt} siteKey={turnstileSiteKey} onToken={onToken} />
      {state.error ? <p role="alert" className="text-sm text-danger">{state.error}</p> : null}
      <button type="submit" disabled={pending || !token}
        className="rounded-sm bg-accent px-4 py-2 font-semibold text-on-accent disabled:opacity-50">
        {pending ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
