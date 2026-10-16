import { ActionForm } from "../../components/ActionForm";
import { buttonClass, inputClass, labelClass } from "../../components/classes";
import type { FormResult } from "../../components/useActionForm";
import type { ZoneRow } from "../server/queries";

type Props = { zone: ZoneRow; action: (prev: FormResult, formData: FormData) => Promise<FormResult> };

/** One delivery zone: its charge and the optional order amount above which delivery is free. */
export function ZoneForm({ zone, action }: Props) {
  return (
    <ActionForm action={action} className="flex flex-col gap-3 rounded-sm border border-border p-3">
      <input type="hidden" name="id" value={zone.id} />
      <h3 className="font-semibold">
        {zone.name}
        {zone.isDefault ? <span className="ml-2 text-sm font-normal text-text-muted">Every area not ticked below</span> : null}
      </h3>
      <div className="flex flex-wrap items-end gap-3">
        <label className={labelClass}>
          Charge (৳)
          <input name="charge" type="number" min={0} max={100000} required defaultValue={zone.charge} className={`${inputClass} w-32`} />
        </label>
        <label className={labelClass}>
          Free over (৳, optional)
          <input name="freeOver" type="number" min={1} defaultValue={zone.freeOver ?? ""} className={`${inputClass} w-40`} />
        </label>
        <button type="submit" className={buttonClass}>Save</button>
      </div>
    </ActionForm>
  );
}
