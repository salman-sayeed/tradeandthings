"use client";

import { useState } from "react";
import { smallButtonClass } from "./classes";

/** Copies a value (a phone number) to paste into another site. */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={smallButtonClass}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          // Clipboard blocked: the value is on screen to copy by hand.
        }
      }}
    >
      {copied ? "Copied" : label}
    </button>
  );
}
