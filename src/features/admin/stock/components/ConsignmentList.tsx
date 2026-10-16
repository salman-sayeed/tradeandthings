import { formatDate } from "@/lib/format-date";
import type { ConsignmentRow } from "../server/queries";

type Props = { rows: ConsignmentRow[] };

/** Consignments, newest first, with the units booked in against each. */
export function ConsignmentList({ rows }: Props) {
  if (!rows.length) return <p className="text-sm text-text-muted">No consignments yet.</p>;
  return (
    <ul className="flex flex-col divide-y divide-border border-y border-border text-sm">
      {rows.map((c) => (
        <li key={c.id} className="flex flex-wrap gap-x-3 gap-y-1 py-2 md:grid md:grid-cols-[10rem_8rem_10rem_6rem_1fr]">
          <span className="font-semibold">{c.number}</span>
          <span>{formatDate(c.receivedOn)}</span>
          <span className="text-text-muted">{c.origin ?? "Origin not set"}</span>
          <span>{c.unitsIn} units in</span>
          <span className="text-text-muted">{c.note}</span>
        </li>
      ))}
    </ul>
  );
}
