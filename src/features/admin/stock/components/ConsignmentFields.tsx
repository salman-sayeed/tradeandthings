import { inputClass, labelClass } from "../../components/classes";

type Props = { origins: { id: number; name: string }[]; today: string };

/** Fields of a new consignment (number, date, origin, note). Used inside both stock forms. */
export function ConsignmentFields({ origins, today }: Props) {
  return (
    <>
      <label className={labelClass}>
        Consignment number
        <input name="consignmentNumber" required maxLength={40} className={inputClass} />
      </label>
      <label className={labelClass}>
        Received on
        <input name="consignmentDate" type="date" required defaultValue={today} max={today} className={inputClass} />
      </label>
      <label className={labelClass}>
        Origin
        <select name="consignmentOrigin" defaultValue="" className={inputClass}>
          <option value="">Not set</option>
          {origins.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
      </label>
      <label className={labelClass}>
        Note (optional)
        <input name="consignmentNote" maxLength={300} className={inputClass} />
      </label>
    </>
  );
}
