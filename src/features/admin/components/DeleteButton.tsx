import { ActionForm } from "./ActionForm";
import { smallButtonClass } from "./classes";
import type { FormResult } from "./useActionForm";

type Props = { id: number; label?: string; confirm: string; action: (prev: FormResult, formData: FormData) => Promise<FormResult> };

/** Delete one row after a confirm. */
export function DeleteButton({ id, label = "Delete", confirm, action }: Props) {
  return (
    <ActionForm action={action} confirm={confirm} className="flex flex-col items-start gap-1">
      <input type="hidden" name="id" value={id} />
      <button type="submit" className={`${smallButtonClass} text-danger`}>{label}</button>
    </ActionForm>
  );
}
