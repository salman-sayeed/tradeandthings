"use client";

import { buttonClass, inputClass, labelClass, primaryButtonClass } from "../../components/classes";
import { FormMessage } from "../../components/FormMessage";
import { useActionForm, type FormResult } from "../../components/useActionForm";

type Props = { paymentId: number; action: (prev: FormResult, formData: FormData) => Promise<FormResult> };

/** Mark paid, or reject with a note the customer sees (review_payment). */
export function ReviewPaymentForm({ paymentId, action }: Props) {
  const { state, pending, formRef, onSubmit } = useActionForm(action, { error: null });
  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="paymentId" value={paymentId} />
      <label className={`${labelClass} min-w-48 flex-1`}>
        Note (required to reject; the customer sees it)
        <input name="note" maxLength={300} className={inputClass} />
      </label>
      <button type="submit" name="decision" value="approve" disabled={pending} className={primaryButtonClass}>Mark paid</button>
      <button type="submit" name="decision" value="reject" disabled={pending} className={`${buttonClass} border-danger text-danger`}>Reject</button>
      <div className="w-full"><FormMessage state={state} /></div>
    </form>
  );
}
