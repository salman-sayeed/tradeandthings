import { z } from "zod";
import { formId, optionalInt, requiredInt } from "../form-fields";

// Delivery zones and the Dhaka city thanas (docs/ADMIN.md 4.10, CHECKOUT.md 5). Charges in BDT.

export const zoneSchema = z.object({
  id: formId,
  charge: requiredInt(0, 100_000),
  freeOver: optionalInt(1, 10_000_000),
});

export const cityThanasSchema = z.object({ areaIds: z.array(formId).max(500) });
