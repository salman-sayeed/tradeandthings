import { ActionForm } from "../../components/ActionForm";
import { cardClass, helpClass, inputClass, labelClass } from "../../components/classes";
import type { FormResult } from "../../components/useActionForm";
import { fieldName, SETTING_GROUPS, SETTINGS } from "../schemas";

type Props = { values: Record<string, number | boolean | null>; action: (prev: FormResult, formData: FormData) => Promise<FormResult> };

/** The General settings tab: Orders, Stock, Protection and Email cards in one form with one Save bar. */
export function SellingSettingsForm({ values, action }: Props) {
  return (
    <ActionForm action={action} saveBar={{ label: "Save settings" }} className="flex max-w-[var(--admin-form-max)] flex-col gap-5">
      {(Object.keys(SETTING_GROUPS) as (keyof typeof SETTING_GROUPS)[]).map((group) => (
        <fieldset key={group} className={`${cardClass} flex flex-col gap-4 p-4 md:p-5`}>
          <legend className="sr-only">{SETTING_GROUPS[group]}</legend>
          <h2 aria-hidden className="text-base font-semibold">{SETTING_GROUPS[group]}</h2>
          {SETTINGS.filter((s) => s.group === group).map((s) =>
            s.kind === "switch" ? (
              <label key={s.key} className="flex items-start gap-3 text-sm">
                <input type="checkbox" name={fieldName(s.key)} defaultChecked={values[s.key] !== false} className="mt-0.5 size-5 accent-[var(--color-accent-text)]" />
                <span className="flex flex-col">
                  <span className="font-medium">{s.label}</span>
                  <span className={helpClass}>{s.help}</span>
                </span>
              </label>
            ) : (
              <label key={s.key} className={labelClass}>
                {s.label}
                <span className={helpClass}>{s.help}</span>
                <input name={fieldName(s.key)} type="number" min={s.min} max={s.max} required
                  defaultValue={typeof values[s.key] === "number" ? (values[s.key] as number) : ""} className={`${inputClass} max-w-40`} />
              </label>
            ),
          )}
        </fieldset>
      ))}
    </ActionForm>
  );
}
