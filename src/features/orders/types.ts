// Props contract for the order page (TRACK-ORDER.md). The customer's view of one order:
// copies saved on the order, never recalculated. The phone is masked on the server.

export type OrderStatus =
  | "pending_confirmation" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled" | "returned";
export type PaymentStatus = "unpaid" | "awaiting_verification" | "paid" | "refunded";

export type OrderItemView = {
  sku: string;
  name: string;
  sizeLabel: string;
  unitPrice: number;
  qty: number;
  lineTotal: number;
  imageUrl: string | null;
};

export type OrderView = {
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  paymentMethodLabel: string;
  needsPaymentProof: boolean;
  paymentInstructions: string | null;
  subtotal: number;
  deliveryCharge: number;
  discount: number;
  total: number;
  paidAmount: number;
  dueAmount: number;
  customerName: string;
  phoneMasked: string;
  address: string | null;
  districtName: string;
  areaName: string;
  note: string | null;
  courierName: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  placedAt: string;
  /** set while a bKash or bank order is unpaid and can still expire */
  paymentDeadline: string | null;
  lastPayment: { status: "submitted" | "verified" | "rejected"; reference: string | null; note: string | null } | null;
  items: OrderItemView[];
  history: { status: string; at: string }[];
};

export type LookupResult = { ok: true; order: OrderView } | { ok: false; message: string };
export type PaymentResult = { ok: true } | { ok: false; message: string; field?: string };
