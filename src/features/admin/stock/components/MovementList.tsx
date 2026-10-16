import { formatDateTime } from "@/lib/format-date";
import type { Movement } from "../server/queries";

const TYPE_LABELS: Record<string, string> = {
  stock_in: "Stock in",
  sale: "Sale",
  adjustment: "Adjustment",
  damaged: "Damaged",
  cancel_restore: "Order cancelled",
  return_restock: "Returned, restocked",
  return_damaged: "Returned, damaged",
};

type Props = { movements: Movement[] };

/** Recent movements of one size, newest first: type, change, reason, consignment, who, when. */
export function MovementList({ movements }: Props) {
  if (!movements.length) return <p className="text-sm text-text-muted">No movements yet.</p>;
  return (
    <ul className="flex flex-col divide-y divide-border border-y border-border text-sm">
      {movements.map((m) => (
        <li key={m.id} className="flex flex-wrap gap-x-3 gap-y-1 py-2 md:grid md:grid-cols-[9rem_10rem_4rem_1fr_8rem]">
          <span className="text-text-muted">{formatDateTime(m.at)}</span>
          <span>{TYPE_LABELS[m.type] ?? m.type}</span>
          <span className={m.change > 0 ? "text-success" : m.change < 0 ? "text-warning" : "text-text-muted"}>
            {m.change > 0 ? `+${m.change}` : m.change === 0 ? `0 (${m.units})` : m.change}
          </span>
          <span className="min-w-0 flex-1">
            {[m.reason, m.consignment && `Consignment ${m.consignment}`, m.orderNumber].filter(Boolean).join(" · ")}
          </span>
          <span className="text-text-muted">{m.by}</span>
        </li>
      ))}
    </ul>
  );
}
