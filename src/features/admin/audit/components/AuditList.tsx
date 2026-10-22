import { ScrollText } from "lucide-react";
import { cardClass } from "../../components/classes";
import { EmptyState } from "../../components/EmptyState";
import { StatusBadge } from "../../components/StatusBadge";
import { TimeAgo } from "../../components/TimeAgo";
import { ACTION_LABELS } from "../changes";
import type { AuditRow } from "../server/queries";

type Props = { rows: AuditRow[] };

/** Audit entries, newest first; each one opens to show the old and new values. Read only. */
export function AuditList({ rows }: Props) {
  if (!rows.length) return <div className={cardClass}><EmptyState icon={ScrollText} title="Nothing matches" text="Try another person, action or date range." /></div>;
  return (
    <ul className={`${cardClass} flex flex-col divide-y divide-border text-sm`}>
      {rows.map((r) => (
        <li key={r.id} className="flex flex-col gap-1 px-4 py-3">
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 md:grid md:grid-cols-[10rem_14rem_10rem_1fr]">
            <span className="text-text-muted"><TimeAgo iso={r.at} /></span>
            <span className="min-w-0 break-all">{r.who}</span>
            <span>
              {r.action === "login_failed"
                ? <StatusBadge tone="danger" label={ACTION_LABELS[r.action] ?? r.action} />
                : <span className="font-semibold">{ACTION_LABELS[r.action] ?? r.action}</span>}
            </span>
            <span className="min-w-0 break-all text-text-muted">
              {r.table ? `${r.table}${r.recordId ? ` #${r.recordId}` : ""}` : ""}
              {r.ip ? ` · IP ${r.ip}` : ""}
              {r.note ? ` · ${r.note}` : ""}
            </span>
          </div>
          {r.changes.length ? (
            <details>
              <summary className="min-h-11 cursor-pointer content-center text-accent-text">
                {r.changes.length} field{r.changes.length === 1 ? "" : "s"}
              </summary>
              <dl className="grid grid-cols-1 gap-x-4 gap-y-1 pb-2 md:grid-cols-[12rem_1fr]">
                {r.changes.map((c) => (
                  <div key={c.field} className="contents">
                    <dt className="font-mono text-text-muted">{c.field}</dt>
                    <dd className="min-w-0 break-all">
                      {c.before !== null ? <span className="text-text-muted line-through">{c.before}</span> : null}
                      {c.before !== null && c.after !== null ? " → " : null}
                      {c.after !== null ? <span>{c.after}</span> : null}
                    </dd>
                  </div>
                ))}
              </dl>
            </details>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
