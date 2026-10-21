import { formatDateTime } from "@/lib/format-date";
import { formatPrice } from "@/lib/format-price";
import type { OrderView } from "../types";

export type PaymentInstructionsProps = Pick<
  OrderView,
  "orderNumber" | "paymentMethodLabel" | "paymentInstructions" | "dueAmount" | "paymentStatus" | "paymentDeadline" | "lastPayment"
> & { children: React.ReactNode };

/** bKash / bank panel: amount, where to send, reference, deadline, then the form (TRACK-ORDER.md 5). */
export function PaymentInstructions(o: PaymentInstructionsProps) {
  const rejected = o.paymentStatus === "unpaid" && o.lastPayment?.status === "rejected";
  return (
    <section aria-labelledby="payment-title" className="flex flex-col gap-3 rounded-md border border-border p-4">
      <h2 id="payment-title" className="text-xl font-semibold">Payment instructions</h2>
      {o.paymentStatus === "awaiting_verification" ? (
        <p role="status" className="text-sm text-success">We will verify your payment and confirm your order.</p>
      ) : null}
      {rejected ? (
        <p role="alert" className="text-sm text-danger">
          We could not verify this payment. Please check and send again.
          {o.lastPayment?.note ? <> ({o.lastPayment.note})</> : null}
        </p>
      ) : null}
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-text-muted">Amount to send</dt>
        <dd className="font-semibold tabular-nums">{formatPrice(o.dueAmount)}</dd>
        <dt className="text-text-muted">Method</dt>
        <dd>{o.paymentMethodLabel}</dd>
        <dt className="text-text-muted">Reference</dt>
        <dd className="font-semibold">{o.orderNumber}</dd>
      </dl>
      {o.paymentInstructions ? <p className="whitespace-pre-line text-sm">{o.paymentInstructions}</p> : null}
      {o.paymentStatus === "unpaid" && o.paymentDeadline ? (
        <p className="text-sm text-warning">
          Please send the payment by {formatDateTime(o.paymentDeadline)}. Unpaid orders are cancelled after 24 hours.
        </p>
      ) : null}
      {o.children}
    </section>
  );
}
