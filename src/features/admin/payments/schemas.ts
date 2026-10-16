import { z } from "zod";
import { checkbox, optionalText, sortOrder } from "../form-fields";

// Payment methods (docs/ADMIN.md 4.10, CHECKOUT.md 6). The bKash number and bank account details
// customers see are part of each method's instructions.

export const paymentMethodSchema = z.object({
  code: z.string().regex(/^[a-z_]{2,20}$/),
  label: z.string().trim().min(2, "Label: at least 2 characters").max(40),
  enabled: checkbox,
  instructions: optionalText(1000),
  sortOrder,
});

/** Reference data ships with placeholder account details that must be replaced before launch. */
export const hasPlaceholder = (text: string | null) => !!text && /PLACEHOLDER|01X{9}|0000000000/.test(text);
