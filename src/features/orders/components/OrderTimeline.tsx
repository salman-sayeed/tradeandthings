import { Check, CircleX, Undo2 } from "lucide-react";
import { formatDateTime } from "@/lib/format-date";
import { buildTimeline, STATUS_LABEL } from "../timeline";
import type { OrderView } from "../types";

export type OrderTimelineProps = Pick<OrderView, "status" | "history" | "courierName" | "trackingNumber" | "trackingUrl">;

/** Five steps with dates; Cancelled/Returned shown as a box (TRACK-ORDER.md section 4). */
export function OrderTimeline({ status, history, courierName, trackingNumber, trackingUrl }: OrderTimelineProps) {
  const { steps, ended } = buildTimeline(status, history);
  return (
    <section aria-labelledby="timeline-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="timeline-title" className="text-xl font-semibold">Order timeline</h2>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${ended ? "bg-text-muted text-on-dark" : "bg-accent text-on-accent"}`}>
          {STATUS_LABEL[status]}
        </span>
      </div>
      {ended ? (
        <div role="status" className="flex gap-3 rounded-md border border-border bg-bg-subtle p-4">
          {ended.status === "cancelled" ? <CircleX aria-hidden className="shrink-0 text-danger" /> : <Undo2 aria-hidden className="shrink-0" />}
          <div>
            <p className="font-semibold">{ended.status === "cancelled" ? "Cancelled" : "Returned"}</p>
            <p className="text-sm text-text-muted">
              {ended.status === "cancelled" ? "This order has been cancelled." : "This order was returned."}
            </p>
            {ended.at ? <p className="text-xs text-text-muted">{formatDateTime(ended.at)}</p> : null}
          </div>
        </div>
      ) : null}
      <ol className={`flex flex-col ${ended ? "opacity-60" : ""}`}>
        {steps.map((step, i) => (
          <li key={step.label} aria-current={step.state === "current" ? "step" : undefined} className="relative flex gap-3 pb-5 last:pb-0">
            {i < steps.length - 1 ? (
              <span aria-hidden className={`absolute left-[13px] top-7 h-[calc(100%-28px)] w-0.5 ${step.state === "done" ? "bg-primary" : "bg-border"}`} />
            ) : null}
            <span aria-hidden className={`flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold ${
              step.state === "upcoming" ? "border-border text-text-muted" : "border-primary bg-accent text-on-accent"}`}>
              {step.state === "done" ? <Check size={14} /> : i + 1}
            </span>
            <div className="flex flex-col">
              <span className={step.state === "upcoming" ? "text-text-muted" : "font-medium"}>{step.label}</span>
              {step.at ? <span className="text-xs text-text-muted">{formatDateTime(step.at)}</span> : null}
              {step.label === "Shipped" && step.state !== "upcoming" && courierName ? (
                <span className="text-sm">
                  {courierName}
                  {trackingNumber ? <>, tracking {trackingUrl ? (
                    <a href={trackingUrl} target="_blank" rel="noopener noreferrer" className="text-accent-text underline">{trackingNumber}</a>
                  ) : trackingNumber}</> : null}
                </span>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
