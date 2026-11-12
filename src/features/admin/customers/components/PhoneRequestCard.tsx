import { ActionForm } from "../../components/ActionForm";
import { buttonClass, cardClass, helpClass, inputClass, labelClass, primaryButtonClass } from "../../components/classes";
import { CopyButton } from "../../components/CopyButton";
import { TimeAgo } from "../../components/TimeAgo";
import type { PhoneRequestRow } from "../server/queries";

type Props = {
  request: PhoneRequestRow;
  action: (prev: { error: string | null }, formData: FormData) => Promise<{ error: string | null; done?: string }>;
};

/** One open phone change (ACCOUNT.md section 5): call the new number, then approve or reject. */
export function PhoneRequestCard({ request: r, action }: Props) {
  return (
    <li className={`${cardClass} flex flex-col gap-3 p-4`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-semibold">{r.name} <span className="font-normal text-text-muted">· {r.email}</span></p>
        <span className="text-sm text-text-muted">Requested <TimeAgo iso={r.requestedAt} /></span>
      </div>
      <p className="flex flex-wrap items-center gap-2 text-sm">
        {r.oldPhone} → <a href={`tel:${r.newPhone}`} className="font-semibold text-accent-text underline">{r.newPhone}</a>
        <CopyButton compact value={r.newPhone} label={`Copy ${r.newPhone}`} />
      </p>
      <ActionForm action={action}>
        <input type="hidden" name="id" value={r.id} />
        <label className={labelClass}>
          Note <span className={helpClass}>Needed to reject; the customer sees it.</span>
          <input name="note" maxLength={500} className={inputClass} placeholder="For example: number did not answer" />
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="submit" name="decision" value="approve" className={primaryButtonClass}>Approve (verified by call)</button>
          <button type="submit" name="decision" value="reject" className={buttonClass}>Reject</button>
        </div>
      </ActionForm>
    </li>
  );
}
