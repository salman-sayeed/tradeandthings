import type { PaymentMethodOption } from "../types";

export type PaymentMethodsProps = {
  methods: PaymentMethodOption[];
  value: string;
  error?: string;
  onChange: (code: string) => void;
};

/** Radio list from the payment_methods table (CHECKOUT.md section 6). Presentational. */
export function PaymentMethods({ methods, value, error, onChange }: PaymentMethodsProps) {
  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={error ? "paymentMethod-error" : undefined}>
      <legend className="mb-2 text-xl font-semibold">Payment method</legend>
      {methods.map((m) => (
        <label key={m.code}
          className="flex min-h-11 cursor-pointer items-start gap-3 rounded-md border border-border p-3 has-checked:border-primary has-checked:bg-bg-subtle">
          <input type="radio" name="paymentMethod" value={m.code} checked={value === m.code}
            onChange={() => onChange(m.code)} className="mt-1 size-4 accent-primary" />
          <span className="flex flex-col">
            <span className="font-medium">{m.label}</span>
            <span className="text-sm text-text-muted">
              {m.needsPaymentProof
                ? "Pay the full amount now. You will see how to pay after placing the order."
                : "Pay when your order arrives."}
            </span>
          </span>
        </label>
      ))}
      {error ? <p id="paymentMethod-error" className="text-sm text-danger">{error}</p> : null}
    </fieldset>
  );
}
