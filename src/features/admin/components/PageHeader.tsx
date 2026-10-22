import { ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { primaryButtonClass } from "./classes";

export type Crumb = { href: string; label: string };

type Props = {
  title: string;
  /** One muted line under the title */
  help?: React.ReactNode;
  /** Sub-pages only: the trail above the title, the last crumb being the parent */
  breadcrumbs?: Crumb[];
  /** The one primary action (New product); an icon button below 640 px */
  action?: { href: string; label: string; icon?: LucideIcon };
  /** Badges next to the title */
  badges?: React.ReactNode;
  /** Secondary actions and the More menu, on the right */
  children?: React.ReactNode;
};

/** The top of every admin screen (ADMIN-UI.md 3.1): breadcrumbs, the h1, a help line, actions. */
export function PageHeader({ title, help, breadcrumbs, action, badges, children }: Props) {
  const parent = breadcrumbs?.at(-1);
  const Icon = action?.icon;
  return (
    <header className="flex flex-col gap-2">
      {breadcrumbs?.length ? (
        <nav aria-label="Breadcrumb" className="text-sm text-text-muted">
          <ol className="hidden flex-wrap items-center gap-1 sm:flex">
            {breadcrumbs.map((c) => (
              <li key={c.href} className="flex items-center gap-1">
                <Link href={c.href} className="hover:text-text hover:underline">{c.label}</Link>
                <ChevronRight aria-hidden size={14} />
              </li>
            ))}
            <li aria-current="page" className="truncate text-text">{title}</li>
          </ol>
          {parent ? (
            <Link href={parent.href} className="inline-flex min-h-8 items-center gap-1 hover:text-text sm:hidden">
              <ChevronLeft aria-hidden size={16} /> {parent.label}
            </Link>
          ) : null}
        </nav>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="min-w-0 break-words text-2xl font-semibold">{title}</h1>
          {badges}
        </div>
        {children || action ? (
          <div className="flex flex-wrap items-center gap-2">
            {children}
            {action ? (
              <Link href={action.href} className={primaryButtonClass} aria-label={Icon ? action.label : undefined}>
                {Icon ? <Icon aria-hidden size={18} /> : null}
                <span className={Icon ? "max-sm:sr-only" : undefined}>{action.label}</span>
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>
      {help ? <p className="max-w-3xl text-sm text-text-muted">{help}</p> : null}
    </header>
  );
}
