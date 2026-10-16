import { z } from "zod";
import { checkbox, formId, optionalInt, requiredInt } from "../form-fields.ts";

// Coupons (docs/ADMIN.md 4.10, CHECKOUT.md 7). Amounts in BDT. Dates are typed in Dhaka time.

/** "2026-10-20T10:00" from a datetime-local input, read as Dhaka time; empty is null. */
export const dhakaDateTime = z.preprocess(
  (v) => (v === "" || v === undefined ? null : v),
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Enter a date and time")
    .transform((v) => new Date(`${v}:00+06:00`).toISOString())
    .nullable(),
);

/** ISO timestamp -> the value a datetime-local input shows, in Dhaka time. */
export function toDhakaInput(iso: string | null): string {
  if (!iso) return "";
  return new Date(new Date(iso).getTime() + 6 * 3600_000).toISOString().slice(0, 16);
}

export const couponSchema = z
  .object({
    id: formId.optional(),
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{3,30}$/, "Code: 3 to 30 letters, numbers or hyphens"),
    type: z.enum(["percent", "fixed"]),
    value: requiredInt(1, 1_000_000),
    maxDiscount: optionalInt(1, 1_000_000),
    minOrder: optionalInt(1, 10_000_000),
    startsAt: dhakaDateTime,
    endsAt: dhakaDateTime,
    usageLimit: optionalInt(1, 1_000_000),
    perPhoneLimit: optionalInt(1, 1000),
    active: checkbox,
  })
  .refine((c) => c.type !== "percent" || c.value <= 100, { path: ["value"], message: "A percent coupon is 1 to 100" })
  .refine((c) => !c.startsAt || !c.endsAt || c.endsAt > c.startsAt, { path: ["endsAt"], message: "The end must be after the start" })
  .transform((c) => ({ ...c, maxDiscount: c.type === "percent" ? c.maxDiscount : null }));
export type CouponInput = z.infer<typeof couponSchema>;

export const toggleSchema = z.object({ id: formId, active: checkbox });

export const listQuerySchema = z.object({
  q: z.string().trim().max(30).catch(""),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});
