import { formatDateTime } from "@/lib/format-date";
import type { FormResult } from "../../components/useActionForm";
import type { BlockRow } from "../server/queries";
import { UnblockButton } from "./UnblockButton";

type Props = { rows: BlockRow[]; unblock: (prev: FormResult, formData: FormData) => Promise<FormResult> };

/** Blocked phones and IPs: reason, who added them and when. */
export function BlockList({ rows, unblock }: Props) {
  if (!rows.length) return <p className="text-sm text-text-muted">Nothing is blocked.</p>;
  return (
    <ul className="flex flex-col divide-y divide-border border-y border-border text-sm">
      {rows.map((b) => (
        <li key={b.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 md:grid md:grid-cols-[4rem_10rem_1fr_10rem_9rem_6rem]">
          <span className="text-text-muted">{b.kind === "phone" ? "Phone" : "IP"}</span>
          <span className="font-mono">{b.value}</span>
          <span className="min-w-0 flex-1">{b.reason}</span>
          <span className="text-text-muted">{b.addedBy}</span>
          <span className="text-text-muted">{formatDateTime(b.addedAt)}</span>
          <UnblockButton id={b.id} action={unblock} />
        </li>
      ))}
    </ul>
  );
}
