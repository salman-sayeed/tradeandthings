"use client";

import { Fragment, useState } from "react";
import { FormMessage } from "./FormMessage";
import { useActionForm, type FormResult } from "./useActionForm";

type Props = {
  action: (prev: FormResult, formData: FormData) => Promise<FormResult>;
  /** Clear the fields after a successful save (forms that add a new row). */
  resetOnSave?: boolean;
  /** Ask before submitting (delete buttons). */
  confirm?: string;
  className?: string;
  children: React.ReactNode;
};

/**
 * A plain admin form around a server action: keeps what was typed when the save fails, shows
 * the error or success line, and (resetOnSave) starts fresh after a save. Its fields can be
 * plain server-rendered inputs; client fields inside (image uploads) are reset too.
 */
export function ActionForm({ action, resetOnSave = false, confirm, className = "flex flex-col gap-3", children }: Props) {
  const [generation, setGeneration] = useState(0);
  const { state, pending, formRef, onSubmit } = useActionForm(action, { error: null }, {
    reset: false,
    onSaved: resetOnSave ? () => setGeneration((g) => g + 1) : undefined,
  });
  return (
    <form
      ref={formRef}
      onSubmit={(event) => {
        if (confirm && !window.confirm(confirm)) return event.preventDefault();
        onSubmit(event);
      }}
      className={className}
    >
      <fieldset disabled={pending} className="contents">
        <Fragment key={generation}>{children}</Fragment>
      </fieldset>
      <FormMessage state={state} />
    </form>
  );
}
