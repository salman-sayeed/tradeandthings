"use client";

import { useEffect, useRef } from "react";

/** Scrolls the tab row so the current tab is visible on a phone (Tabs, ADMIN-UI.md 3.2). */
export function ActiveTabIntoView() {
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    marker.current?.closest("nav")?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  });
  return <span ref={marker} hidden />;
}
