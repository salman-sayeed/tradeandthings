import type { AreaOption, DistrictOption } from "../types";
import { Field, inputClass } from "./Field";

export type ShippingValues = {
  customerName: string;
  phone: string;
  email: string;
  districtId: string;
  areaId: string;
  address: string;
  note: string;
};

export type ShippingFormProps = {
  values: ShippingValues;
  errors: Partial<Record<keyof ShippingValues, string>>;
  districts: DistrictOption[];
  areas: AreaOption[];
  areasLoading: boolean;
  onChange: (field: keyof ShippingValues, value: string) => void;
  /** logged in: the saved-address buttons, above the fields (ACCOUNT.md section 7) */
  picker?: React.ReactNode;
  /** logged in: "Save this address", above the order note */
  saveBox?: React.ReactNode;
};

/** Shipping address (CHECKOUT.md section 4, ACCOUNT.md section 7). Presentational. */
export function ShippingForm({ values, errors, districts, areas, areasLoading, onChange, picker, saveBox }: ShippingFormProps) {
  const a11y = (field: keyof ShippingValues) => ({
    id: field,
    name: field,
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${field}-error` : undefined,
  });
  return (
    <section aria-labelledby="shipping-title" className="flex flex-col gap-4">
      <h2 id="shipping-title" className="text-xl font-semibold">Shipping address</h2>
      {picker}
      <Field id="customerName" label="Full name" required error={errors.customerName}>
        <input {...a11y("customerName")} className={inputClass} autoComplete="name" maxLength={80}
          value={values.customerName} onChange={(e) => onChange("customerName", e.target.value)} />
      </Field>
      <Field id="phone" label="Phone" required error={errors.phone} hint="We will call this number to confirm your order">
        <input {...a11y("phone")} className={inputClass} type="tel" inputMode="tel" autoComplete="tel"
          placeholder="01XXXXXXXXX" maxLength={20} value={values.phone} onChange={(e) => onChange("phone", e.target.value)} />
      </Field>
      <Field id="email" label="Email (optional)" error={errors.email}>
        <input {...a11y("email")} className={inputClass} type="email" autoComplete="email" maxLength={254}
          value={values.email} onChange={(e) => onChange("email", e.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="districtId" label="District" required error={errors.districtId}>
          <select {...a11y("districtId")} className={inputClass} value={values.districtId}
            onChange={(e) => onChange("districtId", e.target.value)}>
            <option value="">Choose district</option>
            {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </Field>
        <Field id="areaId" label="Area / Thana" required error={errors.areaId}>
          <select {...a11y("areaId")} className={inputClass} value={values.areaId}
            disabled={!values.districtId || areasLoading} onChange={(e) => onChange("areaId", e.target.value)}>
            <option value="">{areasLoading ? "Loading…" : "Choose area"}</option>
            {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </Field>
      </div>
      <Field id="address" label="Address (optional)" error={errors.address} hint="House, road, block, locality. If you leave it empty, we will call you for it.">
        <textarea {...a11y("address")} className={inputClass} rows={2} autoComplete="street-address" maxLength={1000}
          value={values.address} onChange={(e) => onChange("address", e.target.value)} />
      </Field>
      {saveBox}
      <Field id="note" label="Order note (optional)" error={errors.note}>
        <textarea {...a11y("note")} className={inputClass} rows={2} maxLength={300}
          value={values.note} onChange={(e) => onChange("note", e.target.value)} />
      </Field>
    </section>
  );
}
