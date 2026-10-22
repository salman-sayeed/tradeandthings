import { z } from "zod";

// Shared by the stock screen forms (client) and their server actions (docs/ADMIN.md 4.7).

const id = z.coerce.number().int().positive();

/** What staff pick in the Adjust form, and the stock_movements type each one writes. */
export const ADJUST_KINDS = {
  stock_in: { label: "Stock in", type: "stock_in", direction: "add" },
  recount: { label: "Recount", type: "adjustment", direction: "either" },
  whatsapp_sale: { label: "WhatsApp sale", type: "adjustment", direction: "remove" },
  phone_sale: { label: "Phone sale", type: "adjustment", direction: "remove" },
  damaged: { label: "Damaged", type: "damaged", direction: "remove" },
} as const;
export type AdjustKind = keyof typeof ADJUST_KINDS;
const kinds = Object.keys(ADJUST_KINDS) as [AdjustKind, ...AdjustKind[]];

/** The adjust_stock arguments for a form choice. Only a recount may go either way. */
export function adjustmentFor(kind: AdjustKind, direction: "add" | "remove", qty: number) {
  const rule = ADJUST_KINDS[kind];
  const sign = rule.direction === "either" ? (direction === "add" ? 1 : -1) : rule.direction === "add" ? 1 : -1;
  return { type: rule.type, qtyChange: sign * qty };
}

/** The reason saved with the movement: the kind, plus the note when there is one. */
export function reasonFor(kind: AdjustKind, note: string): string {
  return note ? `${ADJUST_KINDS[kind].label}: ${note}` : ADJUST_KINDS[kind].label;
}

const optionalId = z.preprocess((v) => (v === "" || v === "new" ? null : v), id.nullable());
const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a date");

export const newConsignmentSchema = z.object({
  number: z.string().trim().min(1, "Enter the consignment number").max(40),
  receivedOn: dateString,
  originId: optionalId,
  note: z.string().trim().max(300).catch(""),
});
export type NewConsignment = z.infer<typeof newConsignmentSchema>;

export const adjustSchema = z
  .object({
    variantId: id,
    kind: z.enum(kinds),
    direction: z.enum(["add", "remove"]).catch("add"),
    qty: z.coerce.number().int("Whole units only").min(1, "Enter at least 1").max(100_000),
    note: z.string().trim().max(200).catch(""),
    consignment: z.string().catch(""), // "", an id, or "new"
  })
  .refine((a) => a.kind !== "stock_in" || a.consignment !== "", {
    path: ["consignment"],
    message: "Stock in needs a consignment",
  })
  .refine((a) => a.kind !== "recount" || a.note !== "", { path: ["note"], message: "Say what the recount found" });
export type AdjustInput = z.infer<typeof adjustSchema>;

export const STOCK_TABS = ["all", "low", "consignments"] as const;
export const stockQuerySchema = z
  .object({
    q: z.string().trim().max(60).catch(""),
    tab: z.enum(STOCK_TABS).optional().catch(undefined),
    view: z.string().optional().catch(undefined), // old links: ?view=low
    page: z.coerce.number().int().min(1).max(1000).catch(1),
    adjust: z.coerce.number().int().positive().optional().catch(undefined),
    new: z.string().optional().catch(undefined),
  })
  .transform(({ view, tab, ...rest }) => ({ ...rest, tab: tab ?? (view === "low" ? "low" : "all") }));
export type StockQuery = z.infer<typeof stockQuerySchema>;

export const pageQuerySchema = z.object({ page: z.coerce.number().int().min(1).max(1000).catch(1) });

export type ActionState = { error: string | null; done?: string };
