import { z } from "zod";
import { phoneSchema } from "../checkout/schemas.ts";

/** "tt 4829-1603 7524", "482916037524", "TT-482916037524" -> "TT-482916037524"; null if not 12 digits. */
export function normalizeOrderNumber(input: string): string | null {
  const digits = input.trim().replace(/^tt/i, "").replace(/[\s-]/g, "");
  return /^\d{12}$/.test(digits) ? `TT-${digits}` : null;
}

export const orderNumberSchema = z
  .string()
  .max(40)
  .transform((v, ctx) => {
    const n = normalizeOrderNumber(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Enter the order number, for example TT-482916037524" });
      return z.NEVER;
    }
    return n;
  });

/** POST /api/orders/lookup (TRACK-ORDER.md section 2): both must match. */
export const lookupSchema = z.object({ number: orderNumberSchema, phone: phoneSchema });
export type LookupInput = z.input<typeof lookupSchema>;

/** The TrxID form on the order page (TRACK-ORDER.md section 5). */
export const paymentSchema = z.object({
  number: orderNumberSchema,
  phone: phoneSchema,
  reference: z.string().trim().min(4, "Enter the TrxID or transfer reference").max(40, "Reference is too long"),
  sender: z.string().trim().max(40, "Too long (40 characters at most)").optional().transform((v) => v || undefined),
});
export type PaymentInput = z.input<typeof paymentSchema>;
