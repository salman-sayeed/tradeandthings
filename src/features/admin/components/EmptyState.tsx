import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { buttonClass } from "./classes";

export type EmptyStateProps = { icon: LucideIcon; title: string; text?: string; action?: { href: string; label: string } };

/** What a list shows when nothing matches, with the next step (ADMIN-UI.md 3.7). */
export function EmptyState({ icon: Icon, title, text, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
      <span className="mb-1 flex size-12 items-center justify-center rounded-full bg-neutral-subtle text-text-muted">
        <Icon aria-hidden size={24} strokeWidth={1.75} />
      </span>
      <p className="font-semibold">{title}</p>
      {text ? <p className="max-w-sm text-sm text-text-muted">{text}</p> : null}
      {action ? <Link href={action.href} className={`${buttonClass} mt-2`}>{action.label}</Link> : null}
    </div>
  );
}
