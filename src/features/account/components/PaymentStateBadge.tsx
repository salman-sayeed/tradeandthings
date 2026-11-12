import { formatDateTime } from "@/lib/format-date";
import type { AccountOrderRow } from "../types";

type Props = Pick<AccountOrderRow, "status" | "paymentStatus" | "paymentMethodLabel" | "needsPaymentProof" | "paymentDeadline">;

/** The payment line under an order (ACCOUNT.md section 4). Nothing on a cancelled order. */
export function PaymentStateBadge({ status, paymentStatus, paymentMethodLabel, needsPaymentProof, paymentDeadline }: Props) {
  if (status === "cancelled") return null;
  if (!needsPaymentProof) return <p className="text-sm text-text-muted">{paymentMethodLabel}</p>;
  if (paymentStatus === "unpaid") {
    return (
      <p className="text-sm font-semibold text-warning">
        {paymentMethodLabel}: Send TrxID{paymentDeadline ? ` by ${formatDateTime(paymentDeadline)}` : ""}
      </p>
    );
  }
  const text = paymentStatus === "awaiting_verification" ? "Verifying payment" : paymentStatus === "paid" ? "Paid" : "Refunded";
  return <p className="text-sm text-text-muted">{paymentMethodLabel}: {text}</p>;
}
