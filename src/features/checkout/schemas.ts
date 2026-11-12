import { z } from "zod";

// Shared by the browser and the server (CHECKOUT.md section 4): the same rules on both sides.

/** 01XXXXXXXXX from 01…, 8801… or +8801… (spaces and dashes ignored); null when invalid. */
export function normalizePhone(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("8801")) digits = digits.slice(2);
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}

export const phoneSchema = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const phone = normalizePhone(v);
    if (!phone) {
      ctx.addIssue({ code: "custom", message: "Enter a valid mobile number, for example 01712345678" });
      return z.NEVER;
    }
    return phone;
  });

const idSchema = z.coerce.number().int().positive();

export const shippingSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, "Enter your full name")
    .max(80, "Name is too long (80 characters at most)")
    .regex(/^[\p{L}\p{M} .'-]+$/u, "Use letters, spaces, dots, hyphens and apostrophes only"),
  phone: phoneSchema,
  email: z
    .string()
    .trim()
    .max(254)
    .refine((v) => v === "" || z.email().safeParse(v).success, "Enter a valid email address, or leave it empty")
    .optional()
    .transform((v) => v || undefined),
  districtId: idSchema.refine(Boolean, "Choose your district"),
  areaId: idSchema.refine(Boolean, "Choose your area or thana"),
  // Optional (owner, Oct 24): staff call when it is missing. The cap only stops abuse.
  address: z
    .string()
    .trim()
    .max(1000, "Address is too long (1000 characters at most)")
    .optional()
    .transform((v) => v || undefined),
  note: z.string().trim().max(300, "Note is too long (300 characters at most)").optional().transform((v) => v || undefined),
});
export type ShippingInput = z.input<typeof shippingSchema>;
export type ShippingFields = keyof ShippingInput;

export const lineItemSchema = z.object({
  variantId: z.string().regex(/^\d{1,18}$/),
  qty: z.number().int().min(1).max(10),
});

/** POST /api/checkout/quote */
export const quoteRequestSchema = z.object({
  items: z.array(lineItemSchema).min(1).max(50),
  districtId: idSchema.nullish(),
  areaId: idSchema.nullish(),
  couponCode: z.string().trim().max(40).nullish(),
  phone: z.string().max(20).nullish(),
});
export type QuoteRequest = z.input<typeof quoteRequestSchema>;

/** The place-order server action's input. */
export const placeOrderSchema = shippingSchema.extend({
  items: z.array(lineItemSchema).min(1).max(50),
  paymentMethod: z.string().regex(/^[a-z_]{2,20}$/, "Choose a payment method"),
  couponCode: z.string().trim().max(40).optional().transform((v) => v || undefined),
  idempotencyKey: z.uuid(),
  expectedTotal: z.number().int().nonnegative(),
  turnstileToken: z.string().max(4096),
  /** honeypot: a hidden field people never fill (CHECKOUT.md section 9) */
  website: z.string().max(200),
  /** milliseconds between the form loading and Place Order */
  fillMs: z.number().int().nonnegative(),
  acceptedTerms: z.literal(true, "Please accept the terms to place your order"),
  /** logged in: save this address to the account under this name (ACCOUNT.md section 7) */
  saveAddressLabel: z.string().trim().max(30, "Use at most 30 characters").optional().transform((v) => v || undefined),
});
export type PlaceOrderInput = z.input<typeof placeOrderSchema>;
