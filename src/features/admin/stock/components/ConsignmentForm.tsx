"use client";

import { primaryButtonClass } from "../../components/classes";
import { useActionForm } from "../../components/useActionForm";
import type { ActionState } from "../schemas";
import { ConsignmentFields } from "./ConsignmentFields";

type Props = {
  origins: { id: number; name: string }[];
  today: string;
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
};

/** Add a consignment before its stock arrives on the stock screen. */
export function ConsignmentForm({ origins, today, action }: Props) {
  const { state, pending, formRef, onSubmit } = useActionForm(action, { error: null });
  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
      <ConsignmentFields origins={origins} today={today} />
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button type="submit" disabled={pending} className={primaryButtonClass}>{pending ? "Saving…" : "Add consignment"}</button>
        <p role="status" className={state.error ? "text-sm text-danger" : "text-sm text-success"}>{state.error ?? state.done ?? ""}</p>
      </div>
    </form>
  );
}
