import { Field, inputClass } from "./Field";

export type SaveAddressBoxProps = {
  checked: boolean;
  label: string;
  error?: string;
  onChecked: (v: boolean) => void;
  onLabel: (v: string) => void;
};

/** Logged in, new address, fewer than 2 saved: save it to the account after ordering. */
export function SaveAddressBox({ checked, label, error, onChecked, onLabel }: SaveAddressBoxProps) {
  return (
    <div className="flex flex-col gap-3 rounded-md bg-bg-subtle p-3">
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" checked={checked} onChange={(e) => onChecked(e.target.checked)} className="h-4 w-4 accent-primary" />
        Save this address to my account
      </label>
      {checked ? (
        <Field id="saveAddressLabel" label="Address name" required error={error} hint="Home, Office, anything you like">
          <input id="saveAddressLabel" name="saveAddressLabel" className={inputClass} maxLength={30} value={label}
            aria-invalid={error ? true : undefined} aria-describedby={error ? "saveAddressLabel-error" : undefined}
            onChange={(e) => onLabel(e.target.value)} />
        </Field>
      ) : null}
    </div>
  );
}
