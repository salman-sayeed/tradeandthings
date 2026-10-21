"use client";

import { useEffect, useState } from "react";
import { readSavedDetails } from "../saved-details";
import { getAreas } from "../server/deliveryZones";
import type { AreaOption } from "../types";
import type { ShippingValues } from "./ShippingForm";

const EMPTY: ShippingValues = { customerName: "", phone: "", email: "", districtId: "", areaId: "", address: "", note: "" };

/** Shipping form values, prefilled from the last order on this browser; areas follow the district. */
export function useShipping() {
  const [values, setValues] = useState<ShippingValues>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [areas, setAreas] = useState<AreaOption[]>([]);
  const [areasLoading, setAreasLoading] = useState(false);

  useEffect(() => {
    const saved = readSavedDetails();
    if (Object.keys(saved).length) setValues((v) => ({ ...v, ...saved }));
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

  const clearError = (field: string) => setErrors((e) => (e[field] ? { ...e, [field]: undefined } : e));

  return { values, errors, setErrors, clearError, areas, areasLoading, onChange };
}
