import { ShopShell } from "@/features/layout/components/ShopShell";

// Customer auth pages (docs/layouts/AUTH.md): the shop's navbar and footer. The pages are
// dynamic and noindex; the shell itself still never reads cookies.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <ShopShell>
      <div className="container-page flex flex-col gap-4 pb-10 pt-4">{children}</div>
    </ShopShell>
  );
}
