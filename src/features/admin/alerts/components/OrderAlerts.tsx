"use client";

import { useEffect, useRef, useState } from "react";
import { playChime, unlockSound } from "../sound";

type Props = { getCount: () => Promise<number> };

const POLL_MS = 30_000;
const TITLE_PREFIX = /^\(\d+\) /;

/**
 * In-panel alert (ADMIN.md 4.2): checks the unconfirmed-order count every 30 seconds while an
 * admin page is open. Shows it as a badge (next to the Orders link) and in the tab title, and
 * chimes when it goes up. Pauses while the tab is hidden; checks again when it comes back.
 */
export function OrderAlerts({ getCount }: Props) {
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
    const titleEl = document.querySelector("title");
    if (!titleEl) return;
    const observer = new MutationObserver(apply);
    observer.observe(titleEl, { childList: true });
    return () => observer.disconnect();
  }, [count]);

  if (!count) return null;
  return (
    <span className="ml-1 rounded-full bg-price px-2 text-xs font-semibold text-on-price" aria-label={`${count} unconfirmed`}>
      {count}
    </span>
  );
}
