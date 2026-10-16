import { ActionForm } from "../../components/ActionForm";
import { inputClass, labelClass, primaryButtonClass } from "../../components/classes";
import type { FormResult } from "../../components/useActionForm";
import { toDhakaInput } from "../schemas";
import type { CouponRow } from "../server/queries";

type Props = { coupon?: CouponRow; action: (prev: FormResult, formData: FormData) => Promise<FormResult> };

/** Create or edit a coupon (CHECKOUT.md 7). Empty optional fields mean "no limit". */
export function CouponForm({ coupon: c, action }: Props) {
  return (
    <ActionForm action={action} className="flex max-w-2xl flex-col gap-4">
      {c ? <input type="hidden" name="id" value={c.id} /> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>
          Code
          <input name="code" required minLength={3} maxLength={30} pattern="[A-Za-z0-9\-]{3,30}" defaultValue={c?.code} className={`${inputClass} uppercase`} />
        </label>
        <label className={labelClass}>
          Type
          <select name="type" defaultValue={c?.type ?? "percent"} className={inputClass}>
            <option value="percent">Percent off</option>
            <option value="fixed">Fixed amount off (৳)</option>
          </select>
        </label>
        <label className={labelClass}>
          Value (percent or ৳)
          <input name="value" type="number" min={1} required defaultValue={c?.value} className={inputClass} />
        </label>
        <label className={labelClass}>
          Maximum discount (৳, percent coupons, optional)
          <input name="maxDiscount" type="number" min={1} defaultValue={c?.maxDiscount ?? ""} className={inputClass} />
        </label>
        <label className={labelClass}>
          Minimum subtotal (৳, optional)
          <input name="minOrder" type="number" min={1} defaultValue={c?.minOrder ?? ""} className={inputClass} />
        </label>
        <span />
        <label className={labelClass}>
          Starts (Dhaka time, optional)
          <input name="startsAt" type="datetime-local" defaultValue={toDhakaInput(c?.startsAt ?? null)} className={inputClass} />
        </label>
        <label className={labelClass}>
          Ends (Dhaka time, optional)
          <input name="endsAt" type="datetime-local" defaultValue={toDhakaInput(c?.endsAt ?? null)} className={inputClass} />
        </label>
        <label className={labelClass}>
          Total uses allowed (optional)
          <input name="usageLimit" type="number" min={1} defaultValue={c?.usageLimit ?? ""} className={inputClass} />
        </label>
        <label className={labelClass}>
          Uses per phone (optional)
          <input name="perPhoneLimit" type="number" min={1} defaultValue={c?.perPhoneLimit ?? ""} className={inputClass} />
        </label>
      </div>
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" name="active" defaultChecked={c?.active ?? true} className="size-5" />
        Active
      </label>
      {c ? <p className="text-sm text-text-muted">Used {c.uses} time{c.uses === 1 ? "" : "s"} so far.</p> : null}
      <div><button type="submit" className={primaryButtonClass}>{c ? "Save coupon" : "Add coupon"}</button></div>
    </ActionForm>
  );
}
