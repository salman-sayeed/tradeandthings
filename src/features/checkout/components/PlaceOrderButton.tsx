import { LoaderCircle } from "lucide-react";

export type PlaceOrderButtonProps = { disabled: boolean; pending: boolean; className?: string };

/** Submits the checkout form. Locks with a spinner as soon as it is clicked (CHECKOUT.md 8). */
export function PlaceOrderButton({ disabled, pending, className = "" }: PlaceOrderButtonProps) {
  return (
    <button
      type="submit"
      form="checkout-form"
      disabled={disabled || pending}
      aria-busy={pending}
      className={`flex min-h-12 items-center justify-center gap-2 rounded-md bg-accent px-6 font-semibold text-on-accent hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {pending ? <LoaderCircle aria-hidden size={18} className="animate-spin" /> : null}
      {pending ? "Placing order…" : "Place Order"}
    </button>
  );
}
