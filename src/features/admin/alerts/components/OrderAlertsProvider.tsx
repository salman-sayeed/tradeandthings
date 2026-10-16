"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { playChime, unlockSound } from "../sound";

type Props = { getCount: () => Promise<number>; children: React.ReactNode };

const POLL_MS = 30_000;
const TITLE_PREFIX = /^\(\d+\) /;

const OrderCountContext = createContext<number | null>(null);

/** The latest unconfirmed-order count (null until the first check). For OrderBadge. */
export function useOrderCount(): number | null {
  return useContext(OrderCountContext);
}

/**
 * In-panel alert (ADMIN.md 4.2): checks the unconfirmed-order count every 30 seconds while an
 * admin page is open, once for the whole panel. Shows it in the tab title and chimes when it goes
 * up; every OrderBadge inside (sidebar Orders link, phone menu button) reads the same count.
 * Pauses while the tab is hidden; checks again when it comes back.
 */
export function OrderAlertsProvider({ getCount, children }: Props) {
  const [count, setCount] = useState<number | null>(null);
  const last = useRef<number | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    const check = async () => {
      clearTimeout(timer);
      try {
        const n = await getCount();
        if (stopped) return;
        if (last.current !== null && n > last.current) playChime();
        last.current = n;
        setCount(n);
      } catch {
        // Offline or signed out: try again next time.
      }
      if (!stopped && document.visibilityState === "visible") timer = setTimeout(check, POLL_MS);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    void check();
    document.addEventListener("visibilitychange", onVisible);
    // Any tap on the page unlocks sound (browsers block it until then).
    document.addEventListener("pointerdown", unlockSound, { once: true });
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      document.removeEventListener("pointerdown", unlockSound);
    };
  }, [getCount]);

  useEffect(() => {
    // Keep the prefix in step with the count, also after Next.js changes the title on navigation.
    const apply = () => {
      const base = document.title.replace(TITLE_PREFIX, "");
      const next = count ? `(${count}) ${base}` : base;
      if (document.title !== next) document.title = next;
    };
    apply();
    // Next.js may swap the <title> element itself on navigation, so watch the whole <head>.
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [count]);

  return <OrderCountContext value={count}>{children}</OrderCountContext>;
}
