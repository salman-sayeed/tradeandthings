export type BadgeTone = "neutral" | "success" | "warning" | "danger";
export type StatusBadgeProps = { tone?: BadgeTone; label: string };

const BG: Record<BadgeTone, string> = {
  neutral: "bg-neutral-subtle",
  success: "bg-success-subtle",
  warning: "bg-warning-subtle",
  danger: "bg-danger-subtle",
};
const DOT: Record<BadgeTone, string> = {
  neutral: "bg-text-muted",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

/** A tinted status pill with dark text and a coloured dot; the label carries the meaning (ADMIN-UI.md 3.7). */
export function StatusBadge({ tone = "neutral", label }: StatusBadgeProps) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-xs font-medium leading-5 ${BG[tone]}`}>
      <span aria-hidden className={`size-1.5 rounded-full ${DOT[tone]}`} />
      {label}
    </span>
  );
}
