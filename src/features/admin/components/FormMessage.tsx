import type { FormResult } from "./useActionForm";

/** The error or success line under an admin form. */
export function FormMessage({ state }: { state: FormResult }) {
  if (!state.error && !state.done) return null;
  return (
    <p role="status" className={`text-sm ${state.error ? "text-danger" : "text-success"}`}>
      {state.error ?? state.done}
    </p>
  );
}
