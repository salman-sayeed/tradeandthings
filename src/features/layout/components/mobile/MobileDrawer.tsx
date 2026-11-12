"use client";

import { X } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { Logo } from "@/components/ui/Logo";
import type { NavCategory } from "../../types";
import { DrawerCategories } from "./DrawerCategories";
import { DrawerProfileCard } from "./DrawerProfileCard";
import { DrawerQuickLinks } from "./DrawerQuickLinks";

type MobileDrawerProps = {
  open: boolean;
  onClose: () => void;
  categories: NavCategory[];
};

/** Slide-in menu from the left: 85% wide up to 360 px. Closes on any link tap. */
export function MobileDrawer({ open, onClose, categories }: MobileDrawerProps) {
  return (
    <Dialog open={open} onClose={onClose} label="Menu" className="h-dvh w-[85vw] max-w-[360px] text-text">
      <div className="flex h-14 items-center justify-between border-b border-border pl-4">
        <Logo size="compact" />
        <button type="button" onClick={onClose} aria-label="Close menu" className="flex min-h-11 min-w-11 items-center justify-center">
          <X aria-hidden size={22} />
        </button>
      </div>
      <div
        className="flex-1 overflow-y-auto pb-2"
        onClick={(event) => (event.target as HTMLElement).closest("a") && onClose()}
      >
        <DrawerProfileCard />
        <DrawerCategories categories={categories} />
        <DrawerQuickLinks />
      </div>
    </Dialog>
  );
}
