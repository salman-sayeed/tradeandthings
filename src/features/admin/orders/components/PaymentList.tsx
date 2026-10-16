import { formatDateTime } from "@/lib/format-date";
import { formatPrice } from "@/lib/format-price";
import type { FormResult } from "../../components/useActionForm";
import type { OrderDetail } from "../server/queries";
import { ReviewPaymentForm } from "./ReviewPaymentForm";

type Props = {
  payments: OrderDetail["payments"];
  methods: Record<string, string>;
  review: (prev: FormResult, formData: FormData) => Promise<FormResult>;
};

const STATUS: Record<string, string> = { submitted: "Waiting for review", verified: "Verified", rejected: "Rejected" };

/** Payments sent or recorded for this order. A submitted one can be marked paid or rejected. */
export function PaymentList({ payments, methods, review }: Props) {
  if (!payments.length) return <p className="text-sm text-text-muted">No payments yet.</p>;
  return (
    <ul className="flex flex-col divide-y divide-border border-y border-border text-sm">
      {payments.map((p) => (
        <li key={p.id} className="flex flex-col gap-2 py-2">
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            <span className="text-text-muted">{formatDateTime(p.createdAt)}</span>
            <span>{methods[p.method] ?? p.method}</span>
            <span className="font-semibold">{formatPrice(p.amount)}</span>
            {p.reference ? <span>Ref <span className="font-mono">{p.reference}</span></span> : null}
            {p.sender ? <span>From <span className="font-mono">{p.sender}</span></span> : null}
            <span className={p.status === "submitted" ? "font-semibold text-warning" : p.status === "rejected" ? "text-danger" : "text-success"}>
              {STATUS[p.status] ?? p.status}
            </span>
            {p.note ? <span className="text-text-muted">{p.note}</span> : null}
          </div>
          {p.status === "submitted" ? <ReviewPaymentForm paymentId={p.id} action={review} /> : null}
        </li>
      ))}
    </ul>
  );
}
