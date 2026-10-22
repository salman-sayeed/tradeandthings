import { ActionForm } from "../../components/ActionForm";
import { inputClass, labelClass, primaryButtonClass } from "../../components/classes";
import type { FormResult } from "../../components/useActionForm";

type Props = { action: (prev: FormResult, formData: FormData) => Promise<FormResult>; afterSave: string };

/** Add an Admin: they get an email link to set a password, then set up two-factor. */
export function InviteForm({ action, afterSave }: Props) {
  return (
    <ActionForm action={action} resetOnSave afterSave={afterSave} className="flex flex-col gap-4">
      <label className={labelClass}>
        Email
        <input name="email" type="email" required maxLength={254} autoComplete="off" className={inputClass} />
      </label>
      <label className={labelClass}>
        Full name
        <input name="fullName" required minLength={2} maxLength={80} autoComplete="off" className={inputClass} />
      </label>
      <button type="submit" className={`${primaryButtonClass} self-start`}>Send invite</button>
    </ActionForm>
  );
}
