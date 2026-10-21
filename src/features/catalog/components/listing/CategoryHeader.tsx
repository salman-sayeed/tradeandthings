import type { Crumb } from "../../types";
import { Breadcrumbs } from "./Breadcrumbs";

type CategoryHeaderProps = { breadcrumbs: Crumb[]; title: string; intro: string | null };

/** Breadcrumb, the page's one H1, and the optional two-line intro (section 2) */
export function CategoryHeader({ breadcrumbs, title, intro }: CategoryHeaderProps) {
  return (
    <header>
      <Breadcrumbs items={breadcrumbs} />
      <h1 className="text-2xl font-semibold md:text-3xl">{title}</h1>
      {intro ? <p className="mt-2 max-w-3xl text-sm text-text-muted md:text-base">{intro}</p> : null}
    </header>
  );
}
