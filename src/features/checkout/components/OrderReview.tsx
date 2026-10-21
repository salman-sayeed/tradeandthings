import { Trash2 } from "lucide-react";
import Link from "next/link";
import type { LineStatus } from "@/features/cart/cart-lines";
import { CartLineSkeleton } from "@/features/cart/components/CartLineSkeleton";
import { LineNotice } from "@/features/cart/components/LineNotice";
import { QtyStepper } from "@/features/cart/components/QtyStepper";
import type { CartLineData } from "@/features/cart/schemas";
import { formatPrice } from "@/lib/format-price";

export type ReviewLine = { variantId: string; qty: number; data: CartLineData | undefined; status: LineStatus };

export type OrderReviewProps = {
  lines: ReviewLine[];
  loading: boolean;
  onQtyChange: (variantId: string, qty: number) => void;
  onRemove: (variantId: string) => void;
};

/** Lines being ordered, with stepper and remove (CHECKOUT.md section 3). Presentational. */
export function OrderReview({ lines, loading, onQtyChange, onRemove }: OrderReviewProps) {
  return (
    <section aria-labelledby="review-title">
      <h2 id="review-title" className="text-xl font-semibold">Order review</h2>
      <ul>
        {lines.map(({ variantId, qty, data, status }) => {
          if (!data && loading) return <CartLineSkeleton key={variantId} />;
          const available = !!data && status.problem !== "unavailable";
          const name = available ? data.name : "This item";
          const dimmed = status.problem === "out_of_stock" || status.problem === "unavailable";
          return (
            <li key={variantId} className="flex gap-3 border-b border-border py-4">
              {available && data.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={data.imageUrl} alt="" width={64} height={80}
                  className={`aspect-[4/5] w-16 shrink-0 rounded-sm bg-bg-subtle object-cover ${dimmed ? "opacity-50" : ""}`} />
              ) : (
                <span className="block aspect-[4/5] w-16 shrink-0 rounded-sm bg-bg-subtle" />
              )}
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-start gap-2">
                  <div className={`min-w-0 flex-1 ${dimmed ? "opacity-50" : ""}`}>
                    {available ? (
                      <Link href={`/product/${data.slug}`} className="line-clamp-2 text-sm font-medium hover:underline">{name}</Link>
                    ) : (
                      <p className="text-sm font-medium">{name}</p>
                    )}
                    {available && data.sizeLabel !== "OS" ? <p className="text-xs text-text-muted">Size: {data.sizeLabel}</p> : null}
                  </div>
                  <button type="button" onClick={() => onRemove(variantId)} aria-label={`Remove ${name}`}
                    className="-mr-3 -mt-3 flex size-11 shrink-0 items-center justify-center text-text-muted hover:text-danger">
                    <Trash2 aria-hidden size={18} />
                  </button>
                </div>
                {available ? (
                  <p className={`flex justify-between text-sm tabular-nums ${dimmed ? "opacity-50" : ""}`}>
                    <span>{formatPrice(data.unitPrice)} × {qty}</span>
                    <span className="font-semibold">{formatPrice(data.unitPrice * qty)}</span>
                  </p>
                ) : null}
                {available && !dimmed ? (
                  <QtyStepper qty={qty} max={status.maxQty} name={name} onChange={(q) => onQtyChange(variantId, q)} />
                ) : null}
                <LineNotice status={status} onFix={() => onQtyChange(variantId, status.maxQty)} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
