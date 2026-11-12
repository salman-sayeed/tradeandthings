import type { CartLineData } from "@/features/cart/schemas";

// Props contract for the checkout components (CHECKOUT.md). Plain data, no database types.

export type DistrictOption = { id: number; name: string };
export type AreaOption = { id: number; name: string };

export type PaymentMethodOption = {
  code: string;
  label: string;
  /** bKash, bank: the customer pays now and sends a TrxID on the order page */
  needsPaymentProof: boolean;
};

export type CouponResult = { code: string; valid: boolean; message: string };

/** The server's quote: the only source of every amount shown at checkout. */
export type CheckoutQuote = {
  lines: CartLineData[];
  subtotal: number;
  /** null until district and area are chosen */
  deliveryCharge: number | null;
  discount: number;
  total: number;
  coupon: CouponResult | null;
};

export type QuoteResponse = { ok: true; quote: CheckoutQuote } | { ok: false };

export type PlaceOrderResult =
  | { ok: true; orderNumber: string; phone: string }
  | {
      ok: false;
      message: string;
      /** form field the message belongs to */
      field?: string;
      /** prices or stock changed: the page refreshes its quote */
      refreshQuote?: boolean;
    };

/** A saved address offered at checkout (ACCOUNT.md section 7). Ids as strings for form values. */
export type CheckoutAddress = {
  id: number;
  label: string;
  fullName: string;
  phone: string;
  districtId: string;
  districtName: string;
  areaId: string;
  areaName: string;
  address: string | null;
  isDefault: boolean;
};

/** Last used details, kept in the browser to prefill the next checkout (CHECKOUT.md section 4). */
export type SavedDetails = {
  customerName: string;
  phone: string;
  email: string;
  districtId: string;
  areaId: string;
  address: string;
};
