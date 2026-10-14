"use client";

import { useActionState } from "react";
import type { FormState } from "../schemas";

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  next?: string;
  submitLabel: string;
};

/** The 6-digit authenticator code, used for first enrolment and every later login. */
export function CodeForm({ action, next, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState(action, { error: null });
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        6-digit code
        <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6}
          required autoFocus className="rounded-sm border border-border px-3 py-2 text-base tracking-widest" />
      </label>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {state.error ? <p role="alert" className="text-sm text-danger">{state.error}</p> : null}
      <button type="submit" disabled={pending}
        className="rounded-sm bg-accent px-4 py-2 font-semibold text-on-accent disabled:opacity-50">
        {pending ? "Checking…" : submitLabel}
      </button>
    </form>
  );
}
