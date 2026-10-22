import { ActionForm } from "../../components/ActionForm";
import { helpClass, inputClass, labelClass, primaryButtonClass } from "../../components/classes";
import type { FormResult } from "../../components/useActionForm";
import type { ZoneRow } from "../server/queries";

type Props = { zone: ZoneRow; action: (prev: FormResult, formData: FormData) => Promise<FormResult>; afterSave: string };

/** One delivery zone in the side panel: its charge and the optional order amount above which delivery is free. */
export function ZoneForm({ zone, action, afterSave }: Props) {
  return (
    <ActionForm action={action} afterSave={afterSave} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={zone.id} />
      {zone.isDefault ? <p className="text-sm text-text-muted">Every area not ticked as Dhaka city uses this zone.</p> : null}
      <label className={labelClass}>
        Charge (৳)
        <input name="charge" type="number" min={0} max={100000} required defaultValue={zone.charge} className={inputClass} />
      </label>
      <label className={labelClass}>
        Free over (৳, optional)
        <input name="freeOver" type="number" min={1} defaultValue={zone.freeOver ?? ""} className={inputClass} />
        <span className={helpClass}>Orders of this amount or more get free delivery. Empty: never free.</span>
      </label>
      <button type="submit" className={`${primaryButtonClass} self-start`}>Save zone</button>
    </ActionForm>
  );
}
