"use client";

import { startTransition, useActionState, useRef, type FormEvent } from "react";

export type FormResult = { error: string | null; done?: string };

/**
 * useActionState for admin forms that keep what was typed when the save fails. React resets a
 * <form action> after every submit; this submits through onSubmit instead and resets only after
 * a successful save (then calls onSaved, e.g. to reset local picker state).
 */
export function useActionForm(
  action: (prev: FormResult, formData: FormData) => Promise<FormResult>,
  initial: FormResult,
  onSaved?: () => void,
) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, dispatch, pending] = useActionState(async (prev: FormResult, formData: FormData) => {
    const result = await action(prev, formData);
    if (!result.error) {
      formRef.current?.reset();
      onSaved?.();
    }
    return result;
  }, initial);
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => dispatch(formData));
  };
  return { state, pending, formRef, onSubmit };
}
