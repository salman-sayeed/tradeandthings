"use client";

import { buttonClass, inputClass, labelClass } from "../../components/classes";
import { FormMessage } from "../../components/FormMessage";
import { useActionForm, type FormResult } from "../../components/useActionForm";

type Props = {
  orderId: number;
  due: number;
  defaultMethod: string;
  methods: { code: string; label: string }[];
  action: (prev: FormResult, formData: FormData) => Promise<FormResult>;
};

/** Money received directly: cash on delivery, cash, part payments (record_payment). */
export function RecordPaymentForm({ orderId, due, defaultMethod, methods, action }: Props) {
  const { state, pending, formRef, onSubmit } = useActionForm(action, { error: null });
  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="orderId" value={orderId} />
      <label className={labelClass}>
        Method
        <select name="method" defaultValue={defaultMethod} className={inputClass}>
          {methods.map((m) => <option key={m.code} value={m.code}>{m.label}</option>)}
        </select>
      </label>
      <label className={labelClass}>
        Amount (৳)
        <input name="amount" type="number" inputMode="numeric" min={1} max={due} step={1} defaultValue={due} required className={`${inputClass} w-32`} />
      </label>
      <label className={labelClass}>
        Reference
        <input name="reference" maxLength={60} className={inputClass} />
      </label>
      <label className={`${labelClass} min-w-40 flex-1`}>
        Note
        <input name="note" maxLength={300} className={inputClass} />
      </label>
      <button type="submit" disabled={pending} className={buttonClass}>Record payment</button>
      <div className="w-full"><FormMessage state={state} /></div>
    </form>
  );
}
