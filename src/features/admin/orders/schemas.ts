import { z } from "zod";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "./status";

// Shared by the order screens (client forms) and their server actions (docs/ADMIN.md 4.3).

const id = z.coerce.number().int().positive();
const code = z.string().regex(/^[a-z_]{2,20}$/);
const optional = <T extends z.ZodType>(schema: T) => z.preprocess((v) => (v === "" ? undefined : v), schema.optional()).catch(undefined);

export const orderListQuerySchema = z.object({
  q: z.string().trim().max(40).catch(""),
  // Default: Pending confirmation, oldest first (ADMIN.md 4.3). "all" shows every status.
  status: z.enum([...ORDER_STATUSES, "all"]).catch("pending_confirmation"),
  payment: optional(z.enum(PAYMENT_STATUSES)),
  method: optional(code),
  channel: optional(code),
  date: optional(z.union([z.literal("today"), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)])),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});
export type OrderListQuery = z.infer<typeof orderListQuerySchema>;

export const ORDER_NUMBER = /^TT-\d{12}$/;

/** Bulk moves from the list (ADMIN-UI.md 3.5): one page, at most 25 orders, one shared cancel reason. */
export const bulkStatusSchema = z
  .object({
    ids: z.array(id).min(1, "Select orders first.").max(25),
    op: z.enum(["confirmed", "packed", "cancelled"]),
    reason: z.string().trim().max(300).catch(""),
  })
  .refine((b) => b.op !== "cancelled" || b.reason !== "", { path: ["reason"], message: "Give a reason for cancelling" });

const note = (max: number) => z.string().trim().max(max).catch("");

export const statusChangeSchema = z
  .object({
    orderId: id,
    status: z.enum(ORDER_STATUSES),
    note: note(300),
    courierName: note(60),
    trackingNumber: note(60),
    trackingUrl: z.union([z.literal(""), z.url().startsWith("https://").max(300)]).catch(""),
  })
  .refine((s) => s.status !== "shipped" || s.courierName !== "", { path: ["courierName"], message: "Enter the courier name" })
  .refine((s) => s.status !== "cancelled" || s.note !== "", { path: ["note"], message: "Give a reason for cancelling" });
export type StatusChange = z.infer<typeof statusChangeSchema>;

/** Returned lines come as return_<itemId>=restock|damaged; anything missing counts as damaged. */
export function returnLines(formData: FormData): { item_id: number; outcome: "restock" | "damaged" }[] {
  const lines: { item_id: number; outcome: "restock" | "damaged" }[] = [];
  for (const [key, value] of formData.entries()) {
    const match = /^return_(\d{1,18})$/.exec(key);
    if (match) lines.push({ item_id: Number(match[1]), outcome: value === "restock" ? "restock" : "damaged" });
  }
  return lines;
}

export const reviewPaymentSchema = z
  .object({
    paymentId: id,
    decision: z.enum(["approve", "reject"]),
    note: note(300),
  })
  .refine((r) => r.decision === "approve" || r.note !== "", { path: ["note"], message: "Tell the customer why it was rejected" });

export const recordPaymentSchema = z.object({
  orderId: id,
  method: code,
  amount: z.coerce.number().int("Whole taka only").positive("Enter the amount").max(10_000_000),
  reference: note(60),
  note: note(300),
});

export const orderNoteSchema = z.object({ orderId: id, note: note(2000) });
