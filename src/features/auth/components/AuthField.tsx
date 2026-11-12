import type { LucideIcon } from "lucide-react";

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, "id" | "name"> & {
  id: string;
  name: string;
  label: string;
  icon: LucideIcon;
  error?: string;
  hint?: string;
  /** Replaces the plain input (PasswordInput uses it for the eye button). */
  trailing?: React.ReactNode;
};

/**
 * A field with a leading icon and a gray placeholder (AUTH.md section 3). The label is for
 * screen readers; sighted users read the placeholder. The error sits under the field.
 * 16 px text so iOS does not zoom.
 */
export function AuthField({ id, name, label, icon: Icon, error, hint, trailing, ...input }: Props) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="flex min-h-11 items-center rounded-sm border border-border bg-bg focus-within:border-primary has-[[aria-invalid=true]]:border-danger">
        <Icon size={18} aria-hidden className="ml-3 shrink-0 text-text-muted" />
        <input
          id={id}
          name={name}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="min-w-0 flex-1 bg-transparent px-3 py-2 text-base outline-none placeholder:text-text-muted"
          {...input}
        />
        {trailing}
      </div>
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-xs text-text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
