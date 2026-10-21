import type { PlaceOrderResult } from "../types";

// place_order error codes (supabase/README.md) -> what the customer reads. Pure, unit-tested.

type Failure = Extract<PlaceOrderResult, { ok: false }>;

export const GENERIC_ERROR = "Something went wrong and your order was not placed. Please try again.";

export function orderErrorMessage(code: string, detail: string | null, shopPhone: string): Failure {
  switch (code) {
    case "invalid_phone":
      return { ok: false, field: "phone", message: "Enter a valid mobile number, for example 01712345678" };
    case "invalid_name":
      return { ok: false, field: "customerName", message: "Enter your full name (2 to 80 characters)" };
    case "invalid_address":
      return { ok: false, field: "address", message: "Enter house, road and area (10 to 250 characters)" };
    case "invalid_note":
      return { ok: false, field: "note", message: "Note is too long (300 characters at most)" };
    case "invalid_area":
      return { ok: false, field: "areaId", message: "Choose your district and area again" };
    case "invalid_payment_method":
      return { ok: false, field: "paymentMethod", message: "Choose a payment method" };
    case "coupon_invalid":
      return { ok: false, field: "coupon", message: detail || "Invalid or expired coupon", refreshQuote: true };
    case "price_changed":
      return { ok: false, message: "Prices have changed. Please check the new total and place your order again.", refreshQuote: true };
    case "cart_problems":
    case "out_of_stock":
      return { ok: false, message: "Some items are no longer available in the quantity you chose. Please check your order.", refreshQuote: true };
    case "rate_limited":
      return { ok: false, message: `Too many orders from this phone or connection today. Please call us on ${shopPhone} to order.` };
    case "blocked":
      return { ok: false, message: `We could not place this order online. Please call us on ${shopPhone}.` };
    default:
      return { ok: false, message: GENERIC_ERROR };
  }
}

/** The code from a Postgres exception message ("invalid_transition: a -> b" -> "invalid_transition"). */
export function errorCode(message: string): string {
  return message.split(":")[0]!.trim();
}
