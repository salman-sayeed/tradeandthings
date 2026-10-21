export type FieldProps = {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
};

/** Label, control, then the field's error. Inputs keep 16 px text so iOS does not zoom. */
export function Field({ id, label, required, error, hint, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {required ? <span aria-hidden className="text-danger"> *</span> : null}
      </label>
      {children}
      {hint && !error ? <p className="text-xs text-text-muted">{hint}</p> : null}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Shared input look (DESIGN-TOKENS.md: inputs use --radius-sm and the border token). */
export const inputClass =
  "min-h-11 w-full rounded-sm border border-border bg-bg px-3 py-2 text-base aria-invalid:border-danger disabled:bg-bg-subtle disabled:text-text-muted";
