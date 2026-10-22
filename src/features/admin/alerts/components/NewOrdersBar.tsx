"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useOrderCount } from "./OrderAlertsProvider";

type Props = { /** Unconfirmed orders when the page was rendered */ shown: number };

/**
 * "2 new orders · Show" above a list (ADMIN-UI.md 3.8): never reload or reorder a list under
 * someone's finger. Fed by the panel's 30-second count; tapping refreshes the page.
 */
export function NewOrdersBar({ shown }: Props) {
  const count = useOrderCount();
  const router = useRouter();
  const [baseline, setBaseline] = useState(shown);
  const [pending, startTransition] = useTransition();
  useEffect(() => setBaseline(shown), [shown]);
  const extra = count === null ? 0 : count - baseline;
  if (extra <= 0) return null;
  return (
    <div role="status" className="flex justify-center">
      <button type="button" disabled={pending}
        onClick={() => startTransition(() => { router.refresh(); window.scrollTo({ top: 0 }); })}
        className="inline-flex min-h-10 items-center gap-2 rounded-full bg-text px-4 text-sm font-semibold text-on-dark shadow-popover hover:opacity-90">
        <RefreshCw aria-hidden size={16} className={pending ? "animate-spin" : undefined} />
        {extra} new order{extra === 1 ? "" : "s"} · Show
      </button>
    </div>
  );
}
