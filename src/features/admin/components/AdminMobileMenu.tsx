"use client";

import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { siteConfig } from "@/config/site";
import { OrderBadge } from "../alerts/components/OrderBadge";

type Props = { children: React.ReactNode };

/**
 * The menu button of the top bar below 1024 px (ADMIN-UI.md 2.2): carries the unconfirmed-order
 * badge and opens the same links as the sidebar in a drawer, which closes after a link tap.
 */
export function AdminMobileMenu({ children }: Props) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  // Also close when the page changes some other way (back button, a redirect after saving).
  useEffect(() => setOpen(false), [pathname]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-bg-subtle lg:hidden"
      >
        <Menu aria-hidden size={22} strokeWidth={1.75} />
        <span className="sr-only">Open menu</span>
        <span className="absolute -right-1 top-0"><OrderBadge /></span>
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Admin menu" className="h-dvh w-[85vw] max-w-[320px]">
        <div className="flex h-[var(--admin-topbar-h)] shrink-0 items-center justify-between border-b border-border pl-5 pr-1">
          <span className="text-lg font-bold">{siteConfig.name}</span>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="flex size-11 items-center justify-center rounded-md hover:bg-bg-subtle">
            <X aria-hidden size={22} strokeWidth={1.75} />
          </button>
        </div>
        <div className="min-h-0 flex-1" onClick={(event) => (event.target as HTMLElement).closest("a") && setOpen(false)}>
          {children}
        </div>
      </Dialog>
    </>
  );
}
