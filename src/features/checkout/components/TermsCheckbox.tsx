export type TermsCheckboxProps = { checked: boolean; error?: string; onChange: (checked: boolean) => void };

const link = "text-accent-text underline hover:text-primary";

/** The one terms box (CHECKOUT.md section 8). Links open in a new tab. Presentational. */
export function TermsCheckbox({ checked, error, onChange }: TermsCheckboxProps) {
  return (
    <div className="flex flex-col gap-1">
      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)}
          className="mt-0.5 size-5 shrink-0 accent-primary" aria-describedby={error ? "terms-error" : undefined} />
        <span>
          I have read and agree to the{" "}
          <a href="/terms" target="_blank" rel="noopener" className={link}>Terms and Conditions</a>,{" "}
          <a href="/privacy" target="_blank" rel="noopener" className={link}>Privacy Policy</a> and{" "}
          <a href="/return-refund" target="_blank" rel="noopener" className={link}>Refund and Return Policy</a>
        </span>
      </label>
      {error ? <p id="terms-error" className="text-sm text-danger">{error}</p> : null}
    </div>
  );
}
