"use client";

import { EllipsisVertical } from "lucide-react";
import Link from "next/link";
import { useId } from "react";
import { siteConfig } from "@/config/site";
import { policiesHref, telHref, whatsappHref } from "../../links";
import { useHoverMenu } from "../useHoverMenu";

/** "More" menu: About Us, Policies, Call Us (number shown as text), WhatsApp. */
export function MoreMenu() {
  const { open, setOpen, rootRef, triggerRef, hoverProps, close } = useHoverMenu<HTMLDivElement>();
  const panelId = useId();
  const item = "flex min-h-11 items-center px-4 text-sm hover:bg-bg-subtle";

  return (
    <div ref={rootRef} className="relative" {...hoverProps}>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 text-sm transition-colors duration-200 hover:text-accent-text focus-visible:text-accent-text aria-expanded:text-accent-text"
      >
        <EllipsisVertical aria-hidden size={22} strokeWidth={1.75} />
        <span>More</span>
      </button>
      <div
        id={panelId}
        hidden={!open}
        className="absolute right-0 top-full z-[var(--z-dropdown)] w-56 rounded-md bg-bg py-2 text-text shadow-popover"
      >
        <ul onClick={close}>
          <li><Link href="/about" className={item}>About Us</Link></li>
          <li><Link href={policiesHref} className={item}>Policies</Link></li>
          <li>
            <a href={telHref} className="flex min-h-11 flex-col justify-center px-4 py-1 text-sm hover:bg-bg-subtle">
              <span>Call Us</span>
              <span className="text-xs text-text-muted">{siteConfig.contact.phone}</span>
            </a>
          </li>
          <li>
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className={item}>WhatsApp</a>
          </li>
        </ul>
      </div>
    </div>
  );
}
