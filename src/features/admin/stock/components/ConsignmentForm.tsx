"use client";

import { ActionForm } from "../../components/ActionForm";
import { primaryButtonClass } from "../../components/classes";
import type { ActionState } from "../schemas";
import { ConsignmentFields } from "./ConsignmentFields";

type Props = {
  origins: { id: number; name: string }[];
  today: string;
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  /** The consignments list: the side panel closes after saving */
  afterSave: string;
};

/** Add a consignment before its stock arrives on the stock screen. */
export function ConsignmentForm({ origins, today, action, afterSave }: Props) {
  return (
    <ActionForm action={action} resetOnSave afterSave={afterSave} className="grid gap-4">
      <ConsignmentFields origins={origins} today={today} />
      <button type="submit" className={`${primaryButtonClass} justify-self-start`}>Add consignment</button>
    </ActionForm>
  );
}
