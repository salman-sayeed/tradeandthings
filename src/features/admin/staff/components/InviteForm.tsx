import { ActionForm } from "../../components/ActionForm";
import { buttonClass, inputClass, labelClass } from "../../components/classes";
import type { FormResult } from "../../components/useActionForm";

type Props = { action: (prev: FormResult, formData: FormData) => Promise<FormResult> };

/** Add an Admin: they get an email link to set a password, then set up two-factor. */
export function InviteForm({ action }: Props) {
  return (
    <ActionForm action={action} resetOnSave className="flex flex-wrap items-end gap-3">
      <label className={`${labelClass} min-w-0 flex-1`}>
        Email
        <input name="email" type="email" required maxLength={254} autoComplete="off" className={inputClass} />
      </label>
      <label className={`${labelClass} min-w-0 flex-1`}>
        Full name
        <input name="fullName" required minLength={2} maxLength={80} autoComplete="off" className={inputClass} />
      </label>
      <button type="submit" className={buttonClass}>Send invite</button>
    </ActionForm>
  );
}
