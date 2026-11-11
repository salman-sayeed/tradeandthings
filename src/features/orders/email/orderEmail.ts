import { siteConfig } from "../../../config/site.ts";
import { formatDateTime } from "../../../lib/format-date.ts";
import { formatPrice } from "../../../lib/format-price.ts";

// Order confirmation email (SPEC section 16): what it says, shared by the HTML and the plain-text
// version. Built on the server from the saved order (server/sendOrderConfirmation.ts), never from
// browser data. Pure and unit-tested.

export type OrderEmailData = {
  orderNumber: string;
  placedAt: string;
  customerName: string;
  email: string;
  phone: string;
  districtName: string;
  areaName: string;
  address: string | null;
  items: { name: string; sizeLabel: string; qty: number; lineTotal: number }[];
  subtotal: number;
  discount: number;
  couponCode: string | null;
  deliveryCharge: number;
  total: number;
  dueAmount: number;
  paymentMethod: string;
  paymentMethodLabel: string;
  needsPaymentProof: boolean;
  paymentInstructions: string | null;
  /** Unpaid bKash or bank order: when it is cancelled (same rule as the order page). */
  paymentDeadline: string | null;
  unpaidHours: number;
  orderUrl: string;
  logoUrl: string;
};

/** "Order TT-… received – Trade & Things" */
export const orderEmailSubject = (o: Pick<OrderEmailData, "orderNumber">) =>
  `Order ${o.orderNumber} received – ${siteConfig.name}`;

export const whatsappUrl = () => `https://wa.me/${siteConfig.contact.whatsapp}`;

export type PaymentBlock =
  | { kind: "cod"; text: string }
  | { kind: "other"; text: string }
  | { kind: "proof"; amount: string; method: string; reference: string; instructions: string | null; trxStep: string; deadline: string | null };

/** COD: pay on arrival. bKash or bank: what the order page's payment panel shows (TRACK-ORDER.md 5). */
export function paymentBlock(o: OrderEmailData): PaymentBlock {
  if (o.needsPaymentProof) {
    const bkash = o.paymentMethod === "bkash";
    return {
      kind: "proof",
      amount: formatPrice(o.dueAmount),
      method: o.paymentMethodLabel,
      reference: o.orderNumber,
      instructions: o.paymentInstructions?.trim() || null,
      trxStep: bkash
        ? "After you pay, open your order page and enter the bKash number you sent from and the TrxID, so we can verify your payment."
        : "After you pay, open your order page and enter the account name or bank and the transfer reference, so we can verify your payment.",
      deadline: o.paymentDeadline
        ? `Please send the payment by ${formatDateTime(o.paymentDeadline)}. Unpaid orders are cancelled after ${o.unpaidHours} hours.`
        : null,
    };
  }
  if (o.paymentMethod === "cod") return { kind: "cod", text: "Pay when it arrives." };
  return { kind: "other", text: o.paymentMethodLabel };
}

export const NO_ADDRESS = "We'll call you to confirm your address.";
export const CALL_NOTE = "We'll call you to confirm your order.";
export const AUTO_NOTE = "This is an automatic email. To reach us, reply to this email or use the contacts above.";

/** Totals rows in order; the discount only when there is one. */
export function totalRows(o: OrderEmailData): { label: string; value: string; strong?: boolean }[] {
  return [
    { label: "Subtotal", value: formatPrice(o.subtotal) },
    ...(o.discount > 0
      ? [{ label: `Discount${o.couponCode ? ` (${o.couponCode})` : ""}`, value: `−${formatPrice(o.discount)}` }]
      : []),
    { label: "Delivery", value: formatPrice(o.deliveryCharge) },
    { label: "Total", value: formatPrice(o.total), strong: true },
  ];
}

/** Plain-text version (every client that hides HTML, and spam filters like having one). */
export function orderEmailText(o: OrderEmailData): string {
  const pay = paymentBlock(o);
  const c = siteConfig.contact;
  const lines = [
    `Hi ${o.customerName},`,
    "",
    `Thank you for your order. We have received it.`,
    `Order number: ${o.orderNumber}`,
    `Placed: ${formatDateTime(o.placedAt)}`,
    `View your order: ${o.orderUrl}`,
    "",
    "ITEMS",
    ...o.items.map((i) => `- ${i.name}, size ${i.sizeLabel}, qty ${i.qty}: ${formatPrice(i.lineTotal)}`),
    "",
    ...totalRows(o).map((r) => `${r.label}: ${r.value}`),
    "",
    "PAYMENT",
    ...(pay.kind === "proof"
      ? [
          `Amount to send: ${pay.amount}`,
          `Method: ${pay.method}`,
          `Reference: ${pay.reference}`,
          ...(pay.instructions ? [pay.instructions] : []),
          pay.trxStep,
          ...(pay.deadline ? [pay.deadline] : []),
        ]
      : [pay.text]),
    "",
    "DELIVERY",
    o.customerName,
    o.phone,
    `${o.areaName}, ${o.districtName}`,
    o.address ?? NO_ADDRESS,
    "",
    CALL_NOTE,
    `Phone: ${c.phone}`,
    `WhatsApp: ${whatsappUrl()}`,
    `Email: ${c.email}`,
    "",
    `${siteConfig.name}, ${c.address}`,
    AUTO_NOTE,
  ];
  return lines.join("\n");
}
