"use client";

import { startTransition, useActionState, useCallback, useEffect, useRef, useState } from "react";
import type { ZodType } from "zod";
import { fieldErrors } from "../schemas";
import type { AuthFormState } from "../types";

type Action = (prev: AuthFormState, formData: FormData) => Promise<AuthFormState>;

/**
 * Shared form logic: Zod in the browser first (same schema as the server), then the server
 * action. Calling the action from onSubmit (not <form action>) keeps what was typed after an
 * error. Each answer from the server asks for a fresh Turnstile token (tokens are single-use).
 */
export function useAuthForm(action: Action, schema?: ZodType) {
  const [state, formAction, pending] = useActionState(action, {});
  const [clientErrors, setClientErrors] = useState<Record<string, string> | null>(null);
  const [token, setToken] = useState("");
  const [attempt, setAttempt] = useState(0);

  const first = useRef(state);
  useEffect(() => {
    if (state === first.current) return;
    setToken("");
    setAttempt((n) => n + 1);
  }, [state]);

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("turnstileToken", token);
    if (schema) {
      const parsed = schema.safeParse(Object.fromEntries(formData));
      if (!parsed.success) {
        setClientErrors(fieldErrors(parsed.error));
        return;
      }
    }
    setClientErrors(null);
    startTransition(() => formAction(formData));
  };

  const onToken = useCallback((t: string) => setToken(t), []);
  const errors = clientErrors ?? state.fields ?? {};
  return { state, errors, pending, onSubmit, token, onToken, attempt };
}
