"use client";

import { useState, type FormEvent } from "react";
import { Field, inputClass } from "@/features/checkout/components/Field";

export type TrackLookupFormProps = {
  initialNumber?: string;
  /** resolves to an error message, or null when the order was found */
  onLookup: (values: { number: string; phone: string }) => Promise<string | null>;
  submitLabel?: string;
};

/** Order number + phone (TRACK-ORDER.md section 2). Spaces and lowercase in the number are fine. */
export function TrackLookupForm({ initialNumber = "", onLookup, submitLabel = "Track order" }: TrackLookupFormProps) {
  const [number, setNumber] = useState(initialNumber);
  const [phone, setPhone] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    const message = await onLookup({ number, phone }).catch(() => "Could not reach the shop. Try again.");
    setPending(false);
    setError(message);
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field id="orderNumber" label="Order number" required>
        <input id="orderNumber" className={inputClass} value={number} placeholder="TT-482916037524" maxLength={40}
          autoComplete="off" autoCapitalize="characters" onChange={(e) => setNumber(e.target.value)} />
      </Field>
      <Field id="lookupPhone" label="Phone number" required hint="The phone number used for the order">
        <input id="lookupPhone" className={inputClass} type="tel" inputMode="tel" autoComplete="tel" value={phone}
          placeholder="01XXXXXXXXX" maxLength={20} onChange={(e) => setPhone(e.target.value)} />
      </Field>
      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
      <button type="submit" disabled={pending || !number.trim() || !phone.trim()}
        className="min-h-12 rounded-md bg-accent px-6 font-semibold text-on-accent hover:bg-primary disabled:opacity-50">
        {pending ? "Looking up…" : submitLabel}
      </button>
    </form>
  );
}
