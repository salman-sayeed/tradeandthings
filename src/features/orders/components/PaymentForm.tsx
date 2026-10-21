"use client";

import { useState, type FormEvent } from "react";
import { Field, inputClass } from "@/features/checkout/components/Field";
import type { PaymentResult } from "../types";

export type PaymentFormProps = {
  method: string;
  /** the reference already sent, editable until verified */
  initialReference: string;
  onSubmit: (values: { reference: string; sender: string }) => Promise<PaymentResult>;
};

/** Sender + TrxID (bKash) or bank reference. One open submission per order (TRACK-ORDER.md 5). */
export function PaymentForm({ method, initialReference, onSubmit }: PaymentFormProps) {
  const [reference, setReference] = useState(initialReference);
  const [sender, setSender] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const bkash = method === "bkash";

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    const result = await onSubmit({ reference, sender }).catch(() => ({ ok: false as const, message: "Could not reach the shop. Try again." }));
    setPending(false);
    if (!result.ok) setError(result);
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3 border-t border-border pt-3">
      <Field id="sender" label={bkash ? "bKash number you sent from" : "Account name or bank"}
        error={error?.field === "sender" ? error.message : undefined}>
        <input id="sender" className={inputClass} value={sender} maxLength={40}
          inputMode={bkash ? "tel" : undefined} onChange={(e) => setSender(e.target.value)} />
      </Field>
      <Field id="reference" label={bkash ? "TrxID" : "Transfer reference"} required
        error={error?.field === "reference" ? error.message : undefined}>
        <input id="reference" className={`${inputClass} uppercase`} value={reference} maxLength={40} autoComplete="off"
          onChange={(e) => setReference(e.target.value)} />
      </Field>
      {error && !error.field ? <p role="alert" className="text-sm text-danger">{error.message}</p> : null}
      <button type="submit" disabled={pending || reference.trim().length < 4}
        className="min-h-11 rounded-md bg-accent px-6 font-semibold text-on-accent hover:bg-primary disabled:opacity-50">
        {pending ? "Sending…" : initialReference ? "Update payment details" : "Send payment details"}
      </button>
    </form>
  );
}
