import { ActionForm } from "../../components/ActionForm";
import { inputClass, labelClass, primaryButtonClass } from "../../components/classes";
import type { FormResult } from "../../components/useActionForm";
import { fieldName, SETTINGS } from "../schemas";

type Props = { values: Record<string, number | boolean | null>; action: (prev: FormResult, formData: FormData) => Promise<FormResult> };

/** Order limits, lookup limit, unpaid-order expiry, low-stock threshold and the checkout bot check. */
export function SellingSettingsForm({ values, action }: Props) {
  return (
    <ActionForm action={action} className="flex max-w-2xl flex-col gap-4">
      {SETTINGS.map((s) =>
        s.kind === "switch" ? (
          <label key={s.key} className="flex items-start gap-3 text-sm">
            <input type="checkbox" name={fieldName(s.key)} defaultChecked={values[s.key] !== false} className="mt-0.5 size-5" />
            <span className="flex flex-col">
              <span className="font-semibold">{s.label}</span>
              <span className="text-text-muted">{s.help}</span>
            </span>
          </label>
        ) : (
          <label key={s.key} className={labelClass}>
            <span className="font-semibold">{s.label}</span>
            <span className="text-text-muted">{s.help}</span>
            <input name={fieldName(s.key)} type="number" min={s.min} max={s.max} required
              defaultValue={typeof values[s.key] === "number" ? (values[s.key] as number) : ""} className={`${inputClass} w-32`} />
          </label>
        ),
      )}
      <div><button type="submit" className={primaryButtonClass}>Save settings</button></div>
    </ActionForm>
  );
}
