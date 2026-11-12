import type { LucideIcon } from "lucide-react";
import Link from "next/link";

type Props = { icon: LucideIcon; title: string; action?: { href: string; label: string }; children?: React.ReactNode };

/** Empty list in the account pages: icon, text, one link. */
export function EmptyState({ icon: Icon, title, action, children }: Props) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-border px-4 py-10 text-center">
      <Icon size={32} aria-hidden className="text-text-muted" />
      <p className="font-semibold">{title}</p>
      {action ? (
        <Link href={action.href} className="flex min-h-11 items-center rounded-sm bg-accent px-4 font-semibold text-on-accent hover:bg-primary">
          {action.label}
        </Link>
      ) : null}
      {children}
    </div>
  );
}
