import { z } from "zod";

// Selling settings (docs/ADMIN.md 4.10). Keys and ranges of the settings rows this screen edits;
// the rows themselves come from the reference data migration.

/** The card each setting sits in on the General tab (ADMIN-UI.md 4). */
export const SETTING_GROUPS = { orders: "Orders", stock: "Stock", protection: "Protection", email: "Email" } as const;
type Group = keyof typeof SETTING_GROUPS;
type NumberSetting = { key: string; label: string; help: string; group: Group; min: number; max: number; kind: "number" };
type SwitchSetting = { key: string; label: string; help: string; group: Group; kind: "switch" };
export type SettingSpec = NumberSetting | SwitchSetting;

export const SETTINGS: SettingSpec[] = [
  { key: "checkout.max_orders_per_phone_per_day", group: "orders", label: "Orders per phone per day", help: "Website orders one phone number may place in 24 hours.", min: 1, max: 100, kind: "number" },
  { key: "checkout.max_orders_per_ip_per_day", group: "orders", label: "Orders per IP per day", help: "Website orders one internet address may place in 24 hours.", min: 1, max: 500, kind: "number" },
  { key: "orders.lookup_attempts_per_10min", group: "protection", label: "Failed order lookups per IP in 10 minutes", help: "Wrong order number or phone attempts before the visitor has to wait.", min: 1, max: 100, kind: "number" },
  { key: "checkout.coupon_attempts_per_10min", group: "protection", label: "Wrong coupon codes per IP in 10 minutes", help: "Unknown or expired codes one internet address may try before it has to wait (stops code guessing).", min: 1, max: 100, kind: "number" },
  { key: "orders.payment_submits_per_10min", group: "protection", label: "Payment submissions per IP in 10 minutes", help: "TrxID submissions from the order page before the visitor has to wait.", min: 1, max: 100, kind: "number" },
  { key: "orders.unpaid_expiry_hours", group: "orders", label: "Unpaid order expiry (hours)", help: "bKash and bank orders not paid in this time are cancelled and their stock released.", min: 1, max: 168, kind: "number" },
  { key: "checkout.low_stock_threshold", group: "stock", label: "Low-stock threshold", help: "At or below this, the shop shows \"Only N left\" and the stock screen lists the size.", min: 0, max: 100, kind: "number" },
  { key: "checkout.max_qty_per_line", group: "orders", label: "Maximum quantity per item", help: "Most of one size a customer can order at once.", min: 1, max: 100, kind: "number" },
  { key: "checkout.turnstile_enabled", group: "protection", label: "Bot check at checkout", help: "Off by default. Turn on only if bots start placing orders; it needs the Turnstile keys in the shop project.", kind: "switch" },
  { key: "email.order_confirmation_enabled", group: "email", label: "Order confirmation email", help: "Emails customers who gave an email address a summary of their order. Needs the Brevo key in the shop project; turn off to stop all order emails.", kind: "switch" },
];

/** Form fields are named by key with dots replaced, since dots are awkward in form names. */
export const fieldName = (key: string) => key.replaceAll(".", "__");

export const settingsSchema = z.object(
  Object.fromEntries(
    SETTINGS.map((s) => [
      fieldName(s.key),
      s.kind === "switch"
        ? z.preprocess((v) => v === "on", z.boolean())
        : z.coerce.number({ error: `${s.label}: enter a number` }).int(`${s.label}: whole numbers only`)
            .min(s.min, `${s.label}: at least ${s.min}`).max(s.max, `${s.label}: at most ${s.max}`),
    ]),
  ),
);
