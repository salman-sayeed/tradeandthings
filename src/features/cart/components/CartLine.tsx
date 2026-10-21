import { X } from "lucide-react";
import Link from "next/link";
import { formatPrice } from "@/lib/format-price";
import type { LineStatus } from "../cart-lines";
import type { CartLineData } from "../schemas";
import { LineNotice } from "./LineNotice";
import { QtyStepper } from "./QtyStepper";

export type CartLineProps = {
  line: CartLineData;
  qty: number;
  status: LineStatus;
  onQtyChange: (qty: number) => void;
  onRemove: () => void;
  /** closes the drawer when a product link is followed */
  onNavigate: () => void;
};

/** One drawer line (CART.md section 3). Presentational. */
export function CartLine({ line, qty, status, onQtyChange, onRemove, onNavigate }: CartLineProps) {
  const name = line.available ? line.name : "This item";
  const dimmed = status.problem === "out_of_stock" || status.problem === "unavailable";
  const href = `/product/${line.slug}`;
  return (
    <li className="flex gap-3 border-b border-border py-4">
      <div className={`shrink-0 ${dimmed ? "opacity-50" : ""}`}>
        {line.available && line.imageUrl ? (
          <Link href={href} onClick={onNavigate} tabIndex={-1} aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={line.imageUrl} alt="" width={64} height={80} className="aspect-[4/5] w-16 rounded-sm bg-bg-subtle object-cover" />
          </Link>
        ) : (
          <span className="block aspect-[4/5] w-16 rounded-sm bg-bg-subtle" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start gap-2">
          <div className={`min-w-0 flex-1 ${dimmed ? "opacity-50" : ""}`}>
            {line.available ? (
              <Link href={href} onClick={onNavigate} className="line-clamp-2 text-sm font-medium hover:underline">
                {name}
              </Link>
            ) : (
              <p className="text-sm font-medium">{name}</p>
            )}
            {line.available && line.sizeLabel !== "OS" ? (
              <p className="text-xs text-text-muted">Size: {line.sizeLabel}</p>
            ) : null}
          </div>
          <button type="button" onClick={onRemove} aria-label={`Remove ${name}`}
            className="-mr-3 -mt-3 flex size-11 shrink-0 items-center justify-center text-text-muted hover:text-text">
            <X aria-hidden size={18} />
          </button>
        </div>
        {line.available ? (
          <p className={`text-sm tabular-nums ${dimmed ? "opacity-50" : ""}`}>
            {formatPrice(line.unitPrice)} × {qty} = <span className="font-semibold">{formatPrice(line.unitPrice * qty)}</span>
          </p>
        ) : null}
        {status.problem !== "unavailable" && status.problem !== "out_of_stock" ? (
          <QtyStepper qty={qty} max={status.maxQty} name={name} onChange={onQtyChange} />
        ) : null}
        <LineNotice status={status} onFix={() => onQtyChange(status.maxQty)} />
      </div>
    </li>
  );
}
