import { ShoppingBag } from "lucide-react";

export type CartEmptyProps = {
  /** Continue shopping: closes the drawer, or a link when shown on the checkout page */
  onContinue?: () => void;
  continueHref?: string;
};

/** "Your Cart is Empty!" (CART.md section 4). No Checkout button. Presentational. */
export function CartEmpty({ onContinue, continueHref }: CartEmptyProps) {
  const button = "inline-flex min-h-11 items-center rounded-md bg-accent px-6 font-semibold text-on-accent hover:bg-primary";
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      <ShoppingBag aria-hidden size={64} strokeWidth={1.25} className="text-text-muted" />
      <h2 className="text-xl font-semibold">Your Cart is Empty!</h2>
      <p className="max-w-xs text-sm text-text-muted">
        You must add items to your cart before you can proceed to checkout.
      </p>
      {continueHref ? (
        <a href={continueHref} className={button}>Continue shopping</a>
      ) : (
        <button type="button" onClick={onContinue} className={button}>Continue shopping</button>
      )}
    </div>
  );
}
