import { z } from "zod";
import { fullNameSchema, passwordSchema } from "../auth/schemas.ts";
import { phoneSchema, shippingSchema } from "../checkout/schemas.ts";

// Shared by the browser and the server (docs/layouts/ACCOUNT.md sections 5, 6 and 8).

export const nameSchema = z.object({ fullName: fullNameSchema });

export const phoneRequestSchema = z.object({ phone: phoneSchema });

export const passwordChangeSchema = z
  .object({
    current: z.string().min(1, "Enter your current password").max(72),
    password: passwordSchema,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The two passwords do not match" })
  .refine((v) => v.password !== v.current, { path: ["password"], message: "Choose a password different from your current one." });

const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

/** Same fields and rules as the checkout address, plus the customer's own name for it. */
export const addressSchema = z.object({
  id: z.coerce.number().int().positive().optional().catch(undefined),
  label: z.string().trim().min(1, "Give this address a name, for example Home").max(30, "Use at most 30 characters"),
  fullName: shippingSchema.shape.customerName,
  phone: phoneSchema,
  districtId: shippingSchema.shape.districtId,
  areaId: shippingSchema.shape.areaId,
  address: shippingSchema.shape.address,
  isDefault: checkbox,
});
export type AddressInput = z.input<typeof addressSchema>;

export const deleteAccountSchema = z.object({
  current: z.string().min(1, "Enter your current password").max(72),
  confirm: z.preprocess((v) => v === "on" || v === "true" || v === true, z.literal(true, "Tick the box to confirm")),
});

/** The most saved addresses an account can have (owner, Nov 12). */
export const MAX_ADDRESSES = 2;

/** 10 orders per page on /account/orders. */
export const ORDERS_PER_PAGE = 10;
