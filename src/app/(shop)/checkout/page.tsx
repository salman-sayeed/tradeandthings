import type { Metadata } from "next";
import Link from "next/link";
import { getAddresses } from "@/features/account/server/queries";
import { getCustomer } from "@/features/auth/server/session";
import { LoginPrompt } from "@/features/checkout/components/LoginPrompt";
import { CheckoutPage } from "@/features/checkout/components/CheckoutPage";
import { getDistricts } from "@/features/checkout/server/deliveryZones";
import { getPaymentMethods, isTurnstileEnabled } from "@/features/checkout/server/getCheckoutSettings";
import { publicEnv } from "@/lib/env";

// Dynamic and never indexed (CHECKOUT.md section 1). Not an ISR page, not a layout.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };

export default async function Checkout({ searchParams }: PageProps<"/checkout">) {
  const { buy, qty } = await searchParams;
  const buyVariantId = typeof buy === "string" && /^\d{1,18}$/.test(buy) ? buy : null;
  const [districts, paymentMethods, turnstileOn, customer] = await Promise.all([
    getDistricts(),
    getPaymentMethods(),
    isTurnstileEnabled(),
    getCustomer(),
  ]);
  const savedAddresses = customer ? await getAddresses() : [];
  // Back to this same checkout after login (Buy Now keeps its item).
  const here = buyVariantId ? `/checkout?buy=${buyVariantId}${typeof qty === "string" && /^\d{1,2}$/.test(qty) ? `&qty=${qty}` : ""}` : "/checkout";

  return (
    <>
      <div className="container-page pt-4">
        <nav aria-label="Breadcrumb" className="text-sm text-text-muted">
          <Link href="/" className="hover:underline">Home</Link> <span aria-hidden>›</span> <span aria-current="page">Checkout</span>
        </nav>
        <h1 className="mt-2 text-2xl font-semibold lg:text-3xl">Checkout</h1>
      </div>
      {/* Guests only, a trial (owner, Nov 12): delete this line to remove it. */}
      {customer ? null : <LoginPrompt next={here} />}
      <CheckoutPage
        districts={districts}
        paymentMethods={paymentMethods}
        turnstileSiteKey={turnstileOn ? (publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? null) : null}
        buyVariantId={buyVariantId}
        profile={customer ? { customerName: customer.name, phone: customer.phone, email: customer.email } : null}
        savedAddresses={savedAddresses}
      />
    </>
  );
}
