import { inputClass } from "./Field";

export type CouponBoxProps = {
  input: string;
  /** the code currently sent with the quote, if any */
  applied: string | null;
  message: { text: string; valid: boolean } | null;
  checking: boolean;
  onInput: (value: string) => void;
  onApply: () => void;
  onRemove: () => void;
};

/** One coupon per order, checked on the server (CHECKOUT.md section 7). Presentational. */
export function CouponBox({ input, applied, message, checking, onInput, onApply, onRemove }: CouponBoxProps) {
  return (
    <section aria-labelledby="coupon-title" className="flex flex-col gap-2">
      <h2 id="coupon-title" className="text-xl font-semibold">Coupon</h2>
      {applied && message?.valid ? (
        <div className="flex items-center justify-between gap-2 rounded-sm border border-border px-3 py-2">
          <span className="text-sm">
            <span className="font-semibold">{applied}</span>
          </span>
          <button type="button" onClick={onRemove} className="min-h-11 text-sm underline">Remove</button>
        </div>
      ) : (
        <div className="flex gap-2">
          <label htmlFor="coupon" className="sr-only">Coupon code</label>
          <input id="coupon" className={`${inputClass} uppercase placeholder:normal-case`} value={input} maxLength={40} placeholder="Enter coupon"
            autoComplete="off" onChange={(e) => onInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onApply();
              }
            }} />
          <button type="button" onClick={onApply} disabled={!input.trim() || checking}
            className="min-h-11 shrink-0 rounded-md border border-text px-4 font-medium hover:bg-bg-subtle disabled:opacity-50">
            {checking ? "Checking…" : "Apply"}
          </button>
        </div>
      )}
      {message ? (
        <p role="status" className={`text-sm ${message.valid ? "text-success" : "text-danger"}`}>{message.text}</p>
      ) : null}
    </section>
  );
}
