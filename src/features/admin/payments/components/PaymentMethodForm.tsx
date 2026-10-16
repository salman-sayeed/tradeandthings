import { ActionForm } from "../../components/ActionForm";
import { buttonClass, inputClass, labelClass } from "../../components/classes";
import type { FormResult } from "../../components/useActionForm";
import { hasPlaceholder } from "../schemas";
import type { PaymentMethodRow } from "../server/queries";

type Props = { method: PaymentMethodRow; action: (prev: FormResult, formData: FormData) => Promise<FormResult> };

/** One payment method: label, on or off, the instructions and account details customers see. */
export function PaymentMethodForm({ method: m, action }: Props) {
  return (
    <ActionForm action={action} className="flex flex-col gap-3 rounded-sm border border-border p-3">
      <input type="hidden" name="code" value={m.code} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{m.label} <span className="font-mono text-sm font-normal text-text-muted">{m.code}</span></h3>
        <span className="text-sm text-text-muted">{m.needsPaymentProof ? "Customer sends a TrxID or bank reference" : "No payment step"}</span>
      </div>
      {hasPlaceholder(m.instructions) ? (
        <p className="text-sm text-warning">These instructions still hold placeholder account details. Replace them before launch.</p>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
        <label className={labelClass}>
          Label
          <input name="label" required minLength={2} maxLength={40} defaultValue={m.label} className={inputClass} />
        </label>
        <label className={labelClass}>
          Sort order
          <input name="sortOrder" type="number" min={0} max={9999} required defaultValue={m.sortOrder} className={inputClass} />
        </label>
      </div>
      <label className={labelClass}>
        Instructions shown to customers (account number, name, reference)
        <textarea name="instructions" rows={3} maxLength={1000} defaultValue={m.instructions} className={inputClass} />
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" name="enabled" defaultChecked={m.enabled} className="size-5" />
          Offered at checkout
        </label>
        <button type="submit" className={buttonClass}>Save</button>
      </div>
    </ActionForm>
  );
}
