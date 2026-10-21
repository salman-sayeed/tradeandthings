import type { LineStatus } from "../cart-lines";
import { MAX_QTY_PER_LINE } from "../constants";

export type LineNoticeProps = { status: LineStatus; onFix?: () => void };

/** The message under a line's stepper (CART.md sections 3 and 5). Shared with checkout. */
export function LineNotice({ status, onFix }: LineNoticeProps) {
  if (status.problem === "unavailable") return <p className="text-sm font-semibold text-danger">No longer available</p>;
  if (status.problem === "out_of_stock") return <p className="text-sm font-semibold text-danger">Out of stock</p>;
  if (status.problem === "not_enough_stock") {
    return (
      <p className="flex items-center gap-2 text-sm text-danger">
        <span className="font-semibold">Only {status.onlyLeft} left</span>
        {onFix ? (
          <button type="button" onClick={onFix} className="min-h-11 underline">Fix</button>
        ) : null}
      </p>
    );
  }
  if (status.onlyLeft !== null) return <p className="text-sm text-warning">Only {status.onlyLeft} left</p>;
  if (status.atCap) return <p className="text-sm text-text-muted">Maximum {MAX_QTY_PER_LINE} per order</p>;
  return null;
}
