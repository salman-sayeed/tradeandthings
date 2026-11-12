import Link from "next/link";
import { AccountNav } from "@/features/account/components/AccountNav";

// /account shell (docs/layouts/ACCOUNT.md section 3): heading and menu only. It reads no session
// (CLAUDE.md rule 6); every page checks the customer itself with requireCustomer().
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-page flex flex-col gap-4 pb-12 pt-4">
      <nav aria-label="Breadcrumb" className="text-sm text-text-muted">
        <Link href="/" className="hover:underline">Home</Link> <span aria-hidden>›</span> <span aria-current="page">My account</span>
      </nav>
      <h1 className="text-2xl font-semibold lg:text-3xl">My account</h1>
      <div className="grid gap-6 lg:grid-cols-[240px_1fr] lg:gap-8">
        <AccountNav />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
