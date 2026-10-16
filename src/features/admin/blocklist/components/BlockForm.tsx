"use client";

import { buttonClass, inputClass, labelClass } from "../../components/classes";
import { useActionForm, type FormResult } from "../../components/useActionForm";

type Props = {
  action: (prev: FormResult, formData: FormData) => Promise<FormResult>;
  /** Fixed kind and value (block button on an order or customer); otherwise staff type them. */
  preset?: { kind: "phone" | "ip"; value: string; label: string };
};

/** Add a phone or IP to the blocklist, with a reason. */
export function BlockForm({ action, preset }: Props) {
  const { state, pending, formRef, onSubmit } = useActionForm(action, { error: null });
  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex flex-wrap items-end gap-3">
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
            <input name="value" required maxLength={60} className={inputClass} />
          </label>
        </>
      )}
      <label className={`${labelClass} min-w-0 flex-1`}>
        Reason{preset ? ` for blocking ${preset.label}` : ""}
        <input name="reason" required minLength={3} maxLength={200} className={inputClass} />
      </label>
      <button type="submit" disabled={pending} className={`${buttonClass} border-danger text-danger`}>
        {preset ? `Block ${preset.label}` : "Block"}
      </button>
      {state.error || state.done ? (
        <p role="status" className={`w-full text-sm ${state.error ? "text-danger" : "text-success"}`}>{state.error ?? state.done}</p>
      ) : null}
    </form>
  );
}
