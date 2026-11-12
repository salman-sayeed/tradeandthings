import { ShopShell } from "@/features/layout/components/ShopShell";

// Storefront pages. The shell never reads cookies (CLAUDE.md rule 6), so these pages stay cached.
export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return <ShopShell>{children}</ShopShell>;
}
