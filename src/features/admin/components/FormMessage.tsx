import { CircleAlert } from "lucide-react";
import type { FormResult } from "./useActionForm";

type Props = { state: FormResult; /** The success went to a toast already */ hideDone?: boolean };

/** The error (or, outside the shell, the success) line under an admin form. */
export function FormMessage({ state, hideDone = false }: Props) {
  if (state.error) {
    return (
      <p role="alert" className="flex items-start gap-2 rounded-md bg-danger-subtle px-3 py-2 text-sm">
        <CircleAlert aria-hidden size={18} className="mt-px shrink-0 text-danger" />
        {state.error}
      </p>
    );
  }
  if (!state.done || hideDone) return null;
  return <p role="status" className="text-sm text-success">{state.done}</p>;
}
