import { buttonClass, inputClass, labelClass } from "../../components/classes";
import type { OrderListQuery } from "../schemas";
import type { Option } from "../server/queries";
import { ORDER_STATUSES, PAYMENT_STATUSES, PAYMENT_LABELS, STATUS_LABELS } from "../status";

type Props = { query: OrderListQuery; methods: Option[]; channels: Option[] };

/** Search and filters in the URL (GET form), so a filtered list can be shared or reloaded. */
export function OrderFilters({ query, methods, channels }: Props) {
  return (
    <form method="get" className="flex flex-wrap items-end gap-3">
      <label className={`${labelClass} min-w-40 flex-1`}>
        Order number or phone
        <input name="q" type="search" defaultValue={query.q} maxLength={40} className={inputClass} />
      </label>
      <label className={labelClass}>
        Status
        <select name="status" defaultValue={query.status} className={inputClass}>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          <option value="all">All statuses</option>
        </select>
      </label>
      <label className={labelClass}>
        Payment
        <select name="payment" defaultValue={query.payment ?? ""} className={inputClass}>
          <option value="">Any</option>
          {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{PAYMENT_LABELS[s]}</option>)}
        </select>
      </label>
      <label className={labelClass}>
        Method
        <select name="method" defaultValue={query.method ?? ""} className={inputClass}>
          <option value="">Any</option>
          {methods.map((m) => <option key={m.code} value={m.code}>{m.label}</option>)}
        </select>
      </label>
      <label className={labelClass}>
        Channel
        <select name="channel" defaultValue={query.channel ?? ""} className={inputClass}>
          <option value="">Any</option>
          {channels.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
        </select>
      </label>
      <label className={labelClass}>
        Placed on
        <input name="date" type="date" defaultValue={query.date === "today" ? "" : (query.date ?? "")} className={inputClass} />
      </label>
      <button type="submit" className={buttonClass}>Filter</button>
    </form>
  );
}
