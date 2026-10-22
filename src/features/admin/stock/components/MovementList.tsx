import { TimeAgo } from "../../components/TimeAgo";
import { cardClass } from "../../components/classes";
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

type Props = { movements: Movement[]; /** Narrow side panel: no columns */ compact?: boolean };

/** Recent movements of one size, newest first: type, change, reason, consignment, who, when. */
export function MovementList({ movements, compact = false }: Props) {
  if (!movements.length) return <p className="text-sm text-text-muted">No movements yet.</p>;
  return (
    <ul className={`${cardClass} flex flex-col divide-y divide-border text-sm ${compact ? "" : "md:text-sm"}`}>
      {movements.map((m) => (
        <li key={m.id} className={`flex flex-wrap gap-x-3 gap-y-1 px-4 py-3 ${compact ? "" : "md:grid md:grid-cols-[8rem_10rem_4rem_1fr_8rem]"}`}>
          <span className="text-text-muted"><TimeAgo iso={m.at} /></span>
          <span className="font-medium">{TYPE_LABELS[m.type] ?? m.type}</span>
          <span className={`tabular-nums font-semibold ${m.change > 0 ? "text-success" : m.change < 0 ? "text-warning" : "text-text-muted"}`}>
            {m.change > 0 ? `+${m.change}` : m.change === 0 ? `0 (${m.units})` : m.change}
          </span>
          <span className={`min-w-0 ${compact ? "basis-full" : "flex-1"}`}>
            {[m.reason, m.consignment && `Consignment ${m.consignment}`, m.orderNumber].filter(Boolean).join(" · ")}
          </span>
          <span className="text-text-muted">{m.by}</span>
        </li>
      ))}
    </ul>
  );
}
