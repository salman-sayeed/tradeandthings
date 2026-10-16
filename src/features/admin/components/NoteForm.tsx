"use client";

import { buttonClass, inputClass, labelClass } from "./classes";
import { FormMessage } from "./FormMessage";
import { useActionForm, type FormResult } from "./useActionForm";

type Props = {
  label: string;
  idName: string;
  idValue: number;
  defaultValue: string | null;
  action: (prev: FormResult, formData: FormData) => Promise<FormResult>;
};

/** One internal staff note (order or customer). Never shown to the customer. */
export function NoteForm({ label, idName, idValue, defaultValue, action }: Props) {
  const { state, pending, formRef, onSubmit } = useActionForm(action, { error: null }, { reset: false });
  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex flex-col gap-2">
      <input type="hidden" name={idName} value={idValue} />
      <label className={labelClass}>
        {label}
        <textarea name="note" rows={3} maxLength={2000} defaultValue={defaultValue ?? ""} className={inputClass} />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={buttonClass}>Save note</button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
