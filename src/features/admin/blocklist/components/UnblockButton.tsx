import { ActionForm } from "../../components/ActionForm";
import { smallButtonClass } from "../../components/classes";
import type { FormResult } from "../../components/useActionForm";

type Props = { id: number; label?: string; action: (prev: FormResult, formData: FormData) => Promise<FormResult> };

/** Remove one blocklist entry (order and customer screens), after a confirm. */
export function UnblockButton({ id, label = "Unblock", action }: Props) {
  return (
    <ActionForm action={action} className="inline-flex items-center gap-2"
      confirm={{ title: `${label}?`, body: "They can place website orders again.", confirmLabel: "Unblock", tone: "danger" }}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" className={smallButtonClass}>{label}</button>
    </ActionForm>
  );
}
