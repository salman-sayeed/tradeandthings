import type { OrderStatus, PaymentStatus } from "@/features/orders/types";

// Props contract for the account pages (docs/layouts/ACCOUNT.md). Plain data, no database types.

export type AccountProfile = {
  name: string;
  email: string;
  phone: string;
};

/** One row of /account/orders (ACCOUNT.md section 4). */
export type AccountOrderRow = {
  orderNumber: string;
  placedAt: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethodLabel: string;
  needsPaymentProof: boolean;
  total: number;
  itemCount: number;
  imageUrl: string | null;
  /** an unpaid bKash or bank order that can still expire */
  paymentDeadline: string | null;
};

export type AccountOrderPage = { rows: AccountOrderRow[]; total: number; page: number; pages: number };

/** A saved address (ACCOUNT.md section 6). Ids are strings for form values. */
export type SavedAddress = {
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

/** The latest phone change request (ACCOUNT.md section 5); null when there is none worth showing. */
export type PhoneRequestView =
  | { status: "pending"; newPhone: string; requestedAt: string }
  | { status: "rejected"; newPhone: string; note: string | null };

/** Account forms reuse the auth form state and hook (error, per-field messages, done). */
export type { AuthFormState as AccountFormState } from "@/features/auth/types";
