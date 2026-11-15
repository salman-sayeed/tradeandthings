"use client";

import { PhoneOff } from "lucide-react";
import { useState } from "react";
import { dangerButtonClass, helpClass, inputClass, labelClass } from "../../components/classes";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { FormMessage } from "../../components/FormMessage";
import { useToast } from "../../components/Toaster";
import { useActionForm, type FormResult } from "../../components/useActionForm";
import { RELEASE_REASON_MIN } from "../schemas";

type Props = {
  userId: string;
  phone: string;
  name: string;
  action: (prev: FormResult, formData: FormData) => Promise<FormResult>;
};



/**
 * Release phone (AUTH.md section 9, System Admin): a confirm dialog with a required reason. The
 * reason lives in state and goes into a hidden field, so it survives the dialog closing.
 */
export function ReleasePhoneButton({ userId, phone, name, action }: Props) {
  const toast = useToast();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const { state, pending, formRef, onSubmit } = useActionForm(action, { error: null }, {
    onSaved: (result) => {
      setReason("");
      if (result.done && toast) toast({ text: result.done });
    },
  });
  const ready = reason.trim().length >= RELEASE_REASON_MIN;

  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex flex-col gap-2">
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="reason" value={reason} />
      <button type="button" disabled={pending} onClick={() => setAsking(true)} className={`${dangerButtonClass} self-start`}>
        <PhoneOff aria-hidden size={16} strokeWidth={1.75} /> Release phone
      </button>
      <FormMessage state={state} hideDone={!!toast} />
      <ConfirmDialog
        open={asking}
        title={`Release ${phone}?`}
        body={`${name} loses this number and must add a phone at their next visit. The number is then free for its real owner. Only do this after calling ${phone} and confirming who owns it.`}
        confirmLabel="Release phone"
        tone="danger"
        confirmDisabled={!ready}
        onCancel={() => setAsking(false)}
        onConfirm={() => { setAsking(false); formRef.current?.requestSubmit(); }}
      >
        <label className={labelClass}>
          Reason <span className={helpClass}>Required. Saved in the audit log.</span>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} rows={3} required
            className={inputClass} placeholder="For example: real owner verified by call" />
        </label>
      </ConfirmDialog>
    </form>
  );
}
