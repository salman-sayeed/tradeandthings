"use client";

import { useEffect, useId, useRef } from "react";

export type FormTab = { key: string; label: string; count?: number; hasError?: boolean };

type Props = {
  tabs: FormTab[];
  active: string;
  onChange: (key: string) => void;
  /** One panel per tab key; all stay mounted so nothing typed is lost */
  panels: Record<string, React.ReactNode>;
  label: string;
};

/**
 * Tabs inside ONE form that saves in one call (the product form, ADMIN-UI.md 3.2): a real ARIA
 * tablist with arrow keys. The active tab is written to ?tab= without a navigation, so a reload
 * reopens it. A tab with an invalid field shows a red dot.
 */
export function FormTabs({ tabs, active, onChange, panels, label }: Props) {
  const id = useId();
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const url = new URL(location.href);
    if (url.searchParams.get("tab") === active) return;
    url.searchParams.set("tab", active);
    history.replaceState(history.state, "", url);
  }, [active]);

  const move = (event: React.KeyboardEvent, index: number) => {
    const next = event.key === "ArrowRight" ? index + 1 : event.key === "ArrowLeft" ? index - 1 : event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : null;
    if (next === null) return;
    event.preventDefault();
    const tab = tabs[(next + tabs.length) % tabs.length]!;
    onChange(tab.key);
    list.current?.querySelector<HTMLButtonElement>(`[data-key="${tab.key}"]`)?.focus();
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="-mx-[var(--gutter)] overflow-x-auto overflow-y-hidden border-b border-border px-[var(--gutter)] [scrollbar-width:none] sm:mx-0 sm:px-0">
        <div ref={list} role="tablist" aria-label={label} className="flex min-w-max gap-1">
          {tabs.map((tab, index) => {
            const current = tab.key === active;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                id={`${id}-${tab.key}-tab`}
                data-key={tab.key}
                aria-selected={current}
                aria-controls={`${id}-${tab.key}`}
                tabIndex={current ? 0 : -1}
                onClick={() => onChange(tab.key)}
                onKeyDown={(event) => move(event, index)}
                className={`-mb-px flex h-11 items-center gap-2 border-b-2 px-3 text-sm transition-colors duration-[var(--duration-fast)] ${
                  current ? "border-text font-semibold" : "border-transparent text-text-muted hover:border-border hover:text-text"
                }`}
              >
                {tab.label}
                {tab.count !== undefined ? <span className="rounded-full bg-neutral-subtle px-2 text-xs leading-5 text-text tabular-nums">{tab.count}</span> : null}
                {tab.hasError ? (
                  <>
                    <span aria-hidden className="size-2 rounded-full bg-danger" />
                    <span className="sr-only">(has errors)</span>
                  </>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
      {tabs.map((tab) => (
        <div key={tab.key} role="tabpanel" id={`${id}-${tab.key}`} aria-labelledby={`${id}-${tab.key}-tab`} hidden={tab.key !== active}
          className="flex flex-col gap-5">
          {panels[tab.key]}
        </div>
      ))}
    </div>
  );
}
