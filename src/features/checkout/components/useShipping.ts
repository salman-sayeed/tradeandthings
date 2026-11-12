"use client";

import { useEffect, useState } from "react";
import { readSavedDetails } from "../saved-details";
import { getAreas } from "../server/deliveryZones";
import type { AreaOption } from "../types";
import type { ShippingValues } from "./ShippingForm";

const EMPTY: ShippingValues = { customerName: "", phone: "", email: "", districtId: "", areaId: "", address: "", note: "" };

/** From the customer's profile when logged in (AUTH.md part A). */
export type ProfilePrefill = { customerName: string; phone: string; email: string };

/** The address fields a saved address fills (ACCOUNT.md section 7). */
export type AddressFill = Pick<ShippingValues, "customerName" | "phone" | "districtId" | "areaId" | "address">;

/**
 * Shipping form values, prefilled from the last order on this browser; when logged in, name,
 * phone and email come from the profile instead, and the default saved address fills the
 * address (part C). Everything stays editable. Areas follow the district.
 */
export function useShipping(profile: ProfilePrefill | null = null, initialAddress: AddressFill | null = null) {
  const [values, setValues] = useState<ShippingValues>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [areas, setAreas] = useState<AreaOption[]>([]);
  const [areasLoading, setAreasLoading] = useState(false);

  useEffect(() => {
    const saved = readSavedDetails();
    const fromProfile = profile ?? {};
    if (Object.keys(saved).length || profile) setValues((v) => ({ ...v, ...saved, ...fromProfile, ...(initialAddress ?? {}) }));
    // Once, on load: the profile never changes while the page is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!values.districtId) {
      setAreas([]);
      return;
    }
    let current = true;
    setAreasLoading(true);
    getAreas(Number(values.districtId))
      .then((list) => {
        if (!current) return;
        setAreas(list);
        // A saved area from another district (or one removed since) is cleared.
        setValues((v) => (v.areaId && !list.some((a) => String(a.id) === v.areaId) ? { ...v, areaId: "" } : v));
      })
      .catch(() => current && setAreas([]))
      .finally(() => current && setAreasLoading(false));
    return () => {
      current = false;
    };
  }, [values.districtId]);

  const onChange = (field: keyof ShippingValues, value: string) => {
    setValues((v) => (field === "districtId" ? { ...v, districtId: value, areaId: "" } : { ...v, [field]: value }));
    setErrors((e) => (e[field] ? { ...e, [field]: undefined } : e));
  };

  /** A saved address was picked (or "new address": the profile's name and phone, empty address). */
  const fill = (address: AddressFill) => {
    setValues((v) => ({ ...v, ...address }));
    setErrors({});
  };

  const clearError = (field: string) => setErrors((e) => (e[field] ? { ...e, [field]: undefined } : e));

  return { values, errors, setErrors, clearError, areas, areasLoading, onChange, fill };
}
