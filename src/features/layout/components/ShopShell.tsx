import { AnalyticsScripts } from "@/features/analytics/components/AnalyticsScripts";
import { CartDrawerHost } from "@/features/cart/components/CartDrawerHost";
import { CartSync } from "@/features/cart/components/CartSync";
import { CartToastHost } from "@/features/cart/components/CartToastHost";
import { publicEnv } from "@/lib/env";
import { FloatingCart } from "./FloatingCart";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";
import { ScrollToTop } from "./ScrollToTop";

// Storefront shell, shared by app/(shop) and app/(auth). Never read cookies, headers or the
// session here (CLAUDE.md rule 6): everything user-dependent (cart count, account menu, toast)
// is a client component that loads after the page.
export function ShopShell({ children }: { children: React.ReactNode }) {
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
