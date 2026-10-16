"use client";

import { smallButtonClass } from "../../components/classes";
import { useActionForm, type FormResult } from "../../components/useActionForm";

type Props = { id: number; label?: string; action: (prev: FormResult, formData: FormData) => Promise<FormResult> };

/** Remove one blocklist entry. */
export function UnblockButton({ id, label = "Unblock", action }: Props) {
  const { state, pending, formRef, onSubmit } = useActionForm(action, { error: null });
  return (
    <form ref={formRef} onSubmit={onSubmit} className="inline-flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <button type="submit" disabled={pending} className={smallButtonClass}>{label}</button>
      {state.error ? <span role="status" className="text-sm text-danger">{state.error}</span> : null}
    </form>
  );
}
