import { formatDateTime } from "@/lib/format-date";
import type { OrderDetail } from "../server/queries";
import { statusLabel } from "../status";

/** Every status change with time, who and note (order_status_history). */
export function StatusHistory({ history }: { history: OrderDetail["history"] }) {
  return (
    <ol className="flex flex-col gap-1 text-sm">
      {history.map((h, i) => (
        <li key={i} className="flex flex-wrap gap-x-3">
          <span className="text-text-muted">{formatDateTime(h.at)}</span>
          <span className="font-semibold">{statusLabel(h.status)}</span>
          {h.by ? <span className="text-text-muted">{h.by}</span> : null}
          {h.note ? <span>{h.note}</span> : null}
        </li>
      ))}
    </ol>
  );
}
