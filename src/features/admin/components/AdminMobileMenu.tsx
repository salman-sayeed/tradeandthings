"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { siteConfig } from "@/config/site";
import { OrderBadge } from "../alerts/components/OrderBadge";

type Props = { children: React.ReactNode };

/**
 * Phone top bar (below 1024 px): the menu button carries the unconfirmed-order badge and opens
 * the same links as the sidebar in a drawer. The drawer closes after a link tap.
 */
export function AdminMobileMenu({ children }: Props) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  // Also close when the page changes some other way (back button, a redirect after saving).
  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="sticky top-0 z-[var(--z-navbar)] flex h-14 items-center justify-between gap-3 border-b border-border bg-bg pl-[var(--gutter)] pr-1 lg:hidden">
      <Link href="/admin" className="truncate font-bold">
        {siteConfig.name} <span className="font-normal text-text-muted">Admin</span>
      </Link>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="flex min-h-11 items-center gap-2 rounded-sm px-3 focus-visible:outline-2 focus-visible:outline-primary"
      >
        <OrderBadge />
        <Menu aria-hidden size={22} />
        <span className="sr-only">Open menu</span>
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Admin menu" className="h-dvh w-[85vw] max-w-[320px]">
        <div className="flex h-14 items-center justify-between border-b border-border pl-4">
          <span className="font-bold">Menu</span>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="flex min-h-11 min-w-11 items-center justify-center">
            <X aria-hidden size={22} />
          </button>
        </div>
        <div className="min-h-0 flex-1" onClick={(event) => (event.target as HTMLElement).closest("a") && setOpen(false)}>
          {children}
        </div>
      </Dialog>
    </header>
  );
}
