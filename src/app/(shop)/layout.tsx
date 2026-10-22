import { AnalyticsScripts } from "@/features/analytics/components/AnalyticsScripts";
import { CartDrawerHost } from "@/features/cart/components/CartDrawerHost";
import { CartSync } from "@/features/cart/components/CartSync";
import { CartToastHost } from "@/features/cart/components/CartToastHost";
import { FloatingCart } from "@/features/layout/components/FloatingCart";
import { Footer } from "@/features/layout/components/Footer";
import { Navbar } from "@/features/layout/components/Navbar";
import { ScrollToTop } from "@/features/layout/components/ScrollToTop";
import { publicEnv } from "@/lib/env";

// Storefront shell. Never read cookies, headers or the session here (CLAUDE.md rule 6):
// everything user-dependent (cart count, toast) is a client component that loads after the page.
export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="flex-1 pt-[var(--navbar-h)]">{children}</main>
      <Footer />
      <FloatingCart />
      <ScrollToTop />
      <CartToastHost />
      <CartDrawerHost />
      <CartSync />
      <AnalyticsScripts pixelId={publicEnv.NEXT_PUBLIC_META_PIXEL_ID} gaId={publicEnv.NEXT_PUBLIC_GA_ID} />
    </>
  );
}
