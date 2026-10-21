import { CircleCheck } from "lucide-react";

/** Shown once, right after checkout (TRACK-ORDER.md section 3). */
export function PlacedBanner() {
  return (
    <div role="status" className="flex items-start gap-3 rounded-md border border-primary bg-bg-subtle p-4">
      <CircleCheck aria-hidden className="shrink-0 text-success" />
      <p>
        <span className="font-semibold">Order placed.</span> We will call you to confirm.
      </p>
    </div>
  );
}
