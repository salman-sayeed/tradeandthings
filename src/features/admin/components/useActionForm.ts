"use client";

import { startTransition, useActionState, useRef, type FormEvent } from "react";

export type FormResult = { error: string | null; done?: string };

/**
 * useActionState for admin forms that keep what was typed when the save fails. React resets a
 * <form action> after every submit; this submits through onSubmit instead and resets only after
 * a successful save (then calls onSaved, e.g. to reset local picker state). Pass reset: false
 * for forms that edit a saved value (a note), so the saved text stays in the field.
 */
export function useActionForm(
  action: (prev: FormResult, formData: FormData) => Promise<FormResult>,
  initial: FormResult,
  { onSaved, reset = true }: { onSaved?: (result: FormResult) => void; reset?: boolean } = {},
) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, dispatch, pending] = useActionState(async (prev: FormResult, formData: FormData) => {
    const result = await action(prev, formData);
    if (!result.error) {
      if (reset) formRef.current?.reset();
      onSaved?.(result);
    }
    return result;
  }, initial);
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Include the clicked button's name and value (e.g. decision=approve), as a normal submit would.
    const formData = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
    startTransition(() => dispatch(formData));
  };
  /** Submit FormData built by hand (bulk actions collect the ticked rows themselves). */
  const submitData = (formData: FormData) => startTransition(() => dispatch(formData));
  return { state, pending, formRef, onSubmit, submitData };
}
