import { Check } from "lucide-react";

export type AddedToastProps = {
  name: string;
  imageSrc: string;
  onViewCart: () => void;
};

/** "Added to cart" confirmation (CART.md section 7). Presentational. */
export function AddedToast({ name, imageSrc, onViewCart }: AddedToastProps) {
  return (
    <div className="flex w-80 max-w-[calc(100vw-2*var(--gutter))] items-center gap-3 rounded-md border border-border bg-bg p-3 shadow-popover">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={imageSrc} alt="" width={40} height={50} className="aspect-[4/5] w-10 shrink-0 rounded-sm object-cover" />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1 text-sm font-semibold">
          <Check aria-hidden size={16} className="text-success" /> Added to cart
        </p>
        <p className="truncate text-xs text-text-muted">{name}</p>
      </div>
      <button
        type="button"
        onClick={onViewCart}
        className="min-h-11 shrink-0 rounded-md border border-text px-3 text-sm hover:bg-bg-subtle"
      >
        View cart
      </button>
    </div>
  );
}
