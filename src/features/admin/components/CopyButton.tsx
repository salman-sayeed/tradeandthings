"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { iconButtonClass, smallButtonClass } from "./classes";

type Props = { value: string; label: string; /** Icon only, beside the value (ADMIN-UI.md 1) */ compact?: boolean };

/** Copies a value (a phone number, an order number) to paste into another site. */
export function CopyButton({ value, label, compact = false }: Props) {
  const [copied, setCopied] = useState(false);
  const Icon = copied ? Check : Copy;
  return (
    <button
      type="button"
      aria-label={compact ? (copied ? "Copied" : label) : undefined}
      title={compact ? label : undefined}
      className={compact ? `${iconButtonClass} size-8! text-text-muted` : smallButtonClass}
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
      <Icon aria-hidden size={compact ? 16 : 14} className={copied ? "text-success" : undefined} />
      {compact ? null : copied ? "Copied" : label}
    </button>
  );
}
