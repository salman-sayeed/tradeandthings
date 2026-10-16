import { buttonClass, inputClass, labelClass } from "../../components/classes";
import { ACTION_LABELS } from "../changes";
import type { AuditQuery } from "../schemas";

type Props = { query: AuditQuery; staff: { email: string; name: string }[] };

/** Person, action type and date range, kept in the URL (ADMIN.md section 1). */
export function AuditFilters({ query, staff }: Props) {
  return (
    <form method="get" className="flex flex-wrap items-end gap-3">
      <label className={`${labelClass} min-w-0 flex-1`}>
        Person (email)
        <input name="person" list="audit-staff" defaultValue={query.person} maxLength={254} className={inputClass} />
        <datalist id="audit-staff">
          {staff.map((s) => <option key={s.email} value={s.email}>{s.name}</option>)}
        </datalist>
      </label>
      <label className={labelClass}>
        Action
        <select name="action" defaultValue={query.action} className={inputClass}>
          <option value="">Any</option>
          {Object.entries(ACTION_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className={labelClass}>
        From
        <input name="from" type="date" defaultValue={query.from} className={inputClass} />
      </label>
      <label className={labelClass}>
        To
        <input name="to" type="date" defaultValue={query.to} className={inputClass} />
      </label>
      <button type="submit" className={buttonClass}>Filter</button>
    </form>
  );
}
