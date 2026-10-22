import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { ActiveTabIntoView } from "./ActiveTabIntoView";

export type Tab = { key: string; label: string; count?: number; icon?: LucideIcon };

type Props = {
  tabs: Tab[];
  active: string;
  hrefFor: (key: string) => string;
  /** Names the tab row for screen readers ("Order status") */
  label: string;
};

/**
 * Tabs as links (ADMIN-UI.md 3.2): the state is ?tab= in the URL, so Back works and the page
 * loads only the active tab's data. Navigation, not an ARIA tablist: aria-current marks the tab.
 */
export function Tabs({ tabs, active, hrefFor, label }: Props) {
  return (
    <nav aria-label={label} className="-mx-[var(--gutter)] overflow-x-auto overflow-y-hidden border-b border-border px-[var(--gutter)] [scrollbar-width:none] sm:mx-0 sm:px-0">
      <ActiveTabIntoView />
      <ul className="flex min-w-max gap-1">
        {tabs.map((tab) => {
          const current = tab.key === active;
          const Icon = tab.icon;
          return (
            <li key={tab.key}>
              <Link
                href={hrefFor(tab.key)}
                aria-current={current ? "page" : undefined}
                scroll={false}
                className={`-mb-px flex h-11 items-center gap-2 border-b-2 px-3 text-sm transition-colors duration-[var(--duration-fast)] ${
                  current ? "border-text font-semibold" : "border-transparent text-text-muted hover:border-border hover:text-text"
                }`}
              >
                {Icon ? <Icon aria-hidden size={16} strokeWidth={1.75} /> : null}
                {tab.label}
                {tab.count !== undefined ? (
                  <span className={`rounded-full px-2 text-xs leading-5 tabular-nums ${current ? "bg-text text-on-dark" : "bg-neutral-subtle text-text"}`}>
                    {tab.count}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** The active tab key from ?tab=, falling back to the first tab when it is missing or unknown. */
export function activeTab<K extends string>(value: unknown, keys: readonly K[]): K {
  return typeof value === "string" && (keys as readonly string[]).includes(value) ? (value as K) : keys[0]!;
}
