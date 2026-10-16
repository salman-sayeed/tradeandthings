import Link from "next/link";
import { formatDateTime } from "@/lib/format-date";
import { formatPrice } from "@/lib/format-price";
import { ActionForm } from "../../components/ActionForm";
import { smallButtonClass } from "../../components/classes";
import type { FormResult } from "../../components/useActionForm";
import type { CouponRow } from "../server/queries";

type Props = { rows: CouponRow[]; toggle: (prev: FormResult, formData: FormData) => Promise<FormResult> };

const discount = (c: CouponRow) =>
  c.type === "percent" ? `${c.value}% off${c.maxDiscount ? `, up to ${formatPrice(c.maxDiscount)}` : ""}` : `${formatPrice(c.value)} off`;

/** Coupons with their discount, limits, uses so far, and an enable or disable button. */
export function CouponList({ rows, toggle }: Props) {
  if (!rows.length) return <p className="text-sm text-text-muted">No coupons.</p>;
  return (
    <ul className="flex flex-col divide-y divide-border border-y border-border text-sm">
      {rows.map((c) => (
        <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 md:grid md:grid-cols-[8rem_1fr_10rem_7rem_6rem]">
          <Link href={`/admin/coupons/${c.id}`} className="font-mono font-semibold text-accent-text underline">{c.code}</Link>
          <span className="min-w-0">
            {discount(c)}
            {c.minOrder ? ` · min ${formatPrice(c.minOrder)}` : ""}
            {c.startsAt || c.endsAt ? (
              <span className="block text-text-muted">
                {c.startsAt ? formatDateTime(c.startsAt) : "now"} – {c.endsAt ? formatDateTime(c.endsAt) : "no end"}
              </span>
            ) : null}
          </span>
          <span className="text-text-muted">
            Used {c.uses}{c.usageLimit ? ` of ${c.usageLimit}` : ""}{c.perPhoneLimit ? ` · ${c.perPhoneLimit} per phone` : ""}
          </span>
          <span className={c.active ? "text-success" : "text-text-muted"}>{c.active ? "Active" : "Disabled"}</span>
          <ActionForm action={toggle} className="flex flex-col items-start gap-1">
            <input type="hidden" name="id" value={c.id} />
            <input type="hidden" name="active" value={c.active ? "false" : "true"} />
            <button type="submit" className={smallButtonClass}>{c.active ? "Disable" : "Enable"}</button>
          </ActionForm>
        </li>
      ))}
    </ul>
  );
}
