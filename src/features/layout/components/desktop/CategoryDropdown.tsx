"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useId } from "react";
import type { NavCategory } from "../../types";
import { useHoverMenu } from "../useHoverMenu";

/**
 * Top-level category with a subcategory panel. Mouse: hover with intent delays. Touch:
 * first tap opens, tapping the label again goes to the category page. Keyboard: the chevron
 * toggles, arrow keys move through the links, Esc closes and returns focus.
 */
export function CategoryDropdown({ category }: { category: NavCategory }) {
  const { open, setOpen, rootRef, triggerRef, hoverProps, close } = useHoverMenu<HTMLLIElement>();
  const panelId = useId();

  const groups = groupChildren(category);

  function onPanelKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const links = Array.from(event.currentTarget.querySelectorAll<HTMLAnchorElement>("a"));
    const index = links.indexOf(document.activeElement as HTMLAnchorElement);
    const next = event.key === "ArrowDown" ? Math.min(index + 1, links.length - 1) : index - 1;
    event.preventDefault();
    if (next < 0) triggerRef.current?.focus();
    else links[next]?.focus();
  }

  return (
    <li ref={rootRef} className="nav-hover" {...hoverProps}>
      <div className="flex items-center">
        <Link
          href={category.href}
          className="flex min-h-10 items-center px-3 text-base font-medium"
          onClick={(event) => {
            // Touch: the first tap opens the panel instead of navigating.
            if (!open && window.matchMedia("(hover: none)").matches) {
              event.preventDefault();
              setOpen(true);
            }
          }}
        >
          <span className="nav-underline">{category.name}</span>
        </Link>
        <button
          ref={triggerRef}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={`${category.name} subcategories`}
          onClick={() => setOpen(!open)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setOpen(true);
              requestAnimationFrame(() => document.getElementById(panelId)?.querySelector("a")?.focus());
            }
          }}
          className="-ml-2 flex min-h-10 min-w-6 items-center justify-center"
        >
          <ChevronDown aria-hidden size={14} />
        </button>
      </div>
      <div
        id={panelId}
        hidden={!open}
        onKeyDown={onPanelKeyDown}
        onClick={(event) => (event.target as HTMLElement).closest("a") && close()}
        className="absolute inset-x-[var(--gutter)] top-full z-[var(--z-dropdown)] rounded-b-md bg-bg p-6 text-text shadow-popover"
      >
        <div className="flex flex-wrap gap-x-12 gap-y-6">
          {groups.map((group) => (
            <div key={group.label ?? "all"}>
              {group.label ? <p className="mb-2 text-sm font-semibold">{group.label}</p> : null}
              <ul className={group.label ? "" : "columns-3 gap-x-12"}>
                {group.links.map((link) => (
                  <li key={link.href + link.name} className="break-inside-avoid">
                  {/* <li key={link.href + link.name} > */}
                    <Link href={link.href} className="flex min-h-9 items-center text-sm hover:text-accent-text">
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </li>
  );
}

/** Footwear: groups by group_label ("Men", "Women"). Others: one list plus the extra links. */
function groupChildren(category: NavCategory) {
  const hasGroups = category.children.some((c) => c.groupLabel);
  if (!hasGroups) {
    return [{ label: null, links: [...category.children, ...category.extraLinks] }];
  }
  const labels = [...new Set(category.children.map((c) => c.groupLabel ?? ""))];
  return labels.map((label) => ({
    label: label || null,
    links: category.children.filter((c) => (c.groupLabel ?? "") === label),
  }));
}
