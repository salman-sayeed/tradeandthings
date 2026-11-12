"use client";

import { useEffect, useState } from "react";
import { FormAlert } from "@/features/auth/components/FormAlert";
import { SubmitButton } from "@/features/auth/components/SubmitButton";
import { useAuthForm } from "@/features/auth/components/useAuthForm";
import { Field, inputClass } from "@/features/checkout/components/Field";
import { getAreas } from "@/features/checkout/server/deliveryZones";
import type { AreaOption, DistrictOption } from "@/features/checkout/types";
import { addressSchema } from "../schemas";
import type { AccountFormState, SavedAddress } from "../types";

type Props = {
  action: (prev: AccountFormState, formData: FormData) => Promise<AccountFormState>;
  districts: DistrictOption[];
  /** null for a new address */
  address: SavedAddress | null;
  /** prefill for a new address (the profile's name and phone) */
  defaults: { fullName: string; phone: string };
  onDone: () => void;
};

/** Add or edit a saved address (ACCOUNT.md section 6): the checkout fields plus a name for it. */
export function AddressForm({ action, districts, address, defaults, onDone }: Props) {
  const form = useAuthForm(action, addressSchema);
  const [districtId, setDistrictId] = useState(address?.districtId ?? "");
  const [areaId, setAreaId] = useState(address?.areaId ?? "");
  const [areas, setAreas] = useState<AreaOption[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (form.state.done) onDone();
  }, [form.state.done, onDone]);

  useEffect(() => {
    if (!districtId) return setAreas([]);
    let current = true;
    setLoading(true);
    getAreas(Number(districtId))
      .then((list) => current && setAreas(list))
      .catch(() => current && setAreas([]))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [districtId]);

  const err = (f: string) => form.errors[f];
  const a11y = (f: string) => ({ id: `addr-${f}`, name: f, "aria-invalid": err(f) ? true : undefined,
    "aria-describedby": err(f) ? `addr-${f}-error` : undefined });

  return (
    <form onSubmit={form.onSubmit} noValidate className="flex flex-col gap-4">
      {form.state.error ? <FormAlert tone="error">{form.state.error}</FormAlert> : null}
      {address ? <input type="hidden" name="id" value={address.id} /> : null}
      <Field id="addr-label" label="Address name" required error={err("label")} hint="Anything you like: Home, Office, Mum's place">
        <input {...a11y("label")} className={inputClass} maxLength={30} placeholder="Home, Office…" defaultValue={address?.label ?? ""} />
      </Field>
      <Field id="addr-fullName" label="Full name" required error={err("fullName")}>
        <input {...a11y("fullName")} className={inputClass} autoComplete="name" maxLength={80} defaultValue={address?.fullName ?? defaults.fullName} />
      </Field>
      <Field id="addr-phone" label="Phone" required error={err("phone")}>
        <input {...a11y("phone")} className={inputClass} type="tel" inputMode="tel" autoComplete="tel" maxLength={20}
          placeholder="01XXXXXXXXX" defaultValue={address?.phone ?? defaults.phone} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="addr-districtId" label="District" required error={err("districtId")}>
          <select {...a11y("districtId")} className={inputClass} value={districtId}
            onChange={(e) => { setDistrictId(e.target.value); setAreaId(""); }}>
            <option value="">Choose district</option>
            {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </Field>
        <Field id="addr-areaId" label="Area / Thana" required error={err("areaId")}>
          <select {...a11y("areaId")} className={inputClass} value={areaId} disabled={!districtId || loading}
            onChange={(e) => setAreaId(e.target.value)}>
            <option value="">{loading ? "Loading…" : "Choose area"}</option>
            {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </Field>
      </div>
      <Field id="addr-address" label="Address (optional)" error={err("address")} hint="House, road, block, locality">
        <textarea {...a11y("address")} className={inputClass} rows={2} autoComplete="street-address" maxLength={1000}
          defaultValue={address?.address ?? ""} />
      </Field>
      {!address?.isDefault ? (
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" name="isDefault" className="h-4 w-4 accent-primary" /> Set as default
        </label>
      ) : null}
      <SubmitButton pending={form.pending}>Save address</SubmitButton>
    </form>
  );
}
