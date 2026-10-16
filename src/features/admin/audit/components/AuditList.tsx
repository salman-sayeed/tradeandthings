import { formatDateTime } from "@/lib/format-date";
import { ACTION_LABELS } from "../changes";
import type { AuditRow } from "../server/queries";

type Props = { rows: AuditRow[] };

/** Audit entries, newest first; each one opens to show the old and new values. Read only. */
export function AuditList({ rows }: Props) {
  if (!rows.length) return <p className="text-sm text-text-muted">Nothing matches.</p>;
  return (
    <ul className="flex flex-col divide-y divide-border border-y border-border text-sm">
      {rows.map((r) => (
        <li key={r.id} className="flex flex-col gap-1 py-2">
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 md:grid md:grid-cols-[10rem_14rem_10rem_1fr]">
            <span className="text-text-muted">{formatDateTime(r.at)}</span>
            <span className="min-w-0 break-all">{r.who}</span>
            <span className={r.action === "login_failed" ? "font-semibold text-danger" : "font-semibold"}>
              {ACTION_LABELS[r.action] ?? r.action}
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
