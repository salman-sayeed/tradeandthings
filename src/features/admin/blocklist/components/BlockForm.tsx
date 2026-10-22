"use client";

import { ActionForm } from "../../components/ActionForm";
import { dangerButtonClass, inputClass, labelClass } from "../../components/classes";
import type { FormResult } from "../../components/useActionForm";

type Props = {
  action: (prev: FormResult, formData: FormData) => Promise<FormResult>;
  /** Fixed kind and value (block button on an order or customer); otherwise staff type them. */
  preset?: { kind: "phone" | "ip"; value: string; label: string };
  /** In the blocklist's side panel: fields stacked, and the panel closes after saving */
  afterSave?: string;
};

/** Add a phone or IP to the blocklist, with a reason. */
export function BlockForm({ action, preset, afterSave }: Props) {
  const stacked = !!afterSave;
  return (
    <ActionForm action={action} resetOnSave afterSave={afterSave} className={stacked ? "flex flex-col gap-4" : "flex flex-wrap items-end gap-3"}>
      {preset ? (
        <>
          <input type="hidden" name="kind" value={preset.kind} />
          <input type="hidden" name="value" value={preset.value} />
        </>
      ) : (
        <>
          <label className={labelClass}>
            Type
            <select name="kind" defaultValue="phone" className={inputClass}>
              <option value="phone">Phone</option>
              <option value="ip">IP address</option>
            </select>
          </label>
          <label className={labelClass}>
            Phone or IP
            <input name="value" required maxLength={60} autoComplete="off" className={inputClass} />
          </label>
        </>
      )}
      <label className={`${labelClass} min-w-0 flex-1`}>
        Reason{preset ? ` for blocking ${preset.label}` : ""}
        <input name="reason" required minLength={3} maxLength={200} className={inputClass} />
      </label>
      <button type="submit" className={`${dangerButtonClass} ${stacked ? "self-start" : ""}`}>
        {preset ? `Block ${preset.label}` : "Block"}
      </button>
    </ActionForm>
  );
}
