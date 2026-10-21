import type { Crumb } from "../../types";
import { Breadcrumbs } from "./Breadcrumbs";

/** Search page header: Home > Search and "Search results for "polo"" (section 12) */
export function SearchHeader({ q, breadcrumbs }: { q: string; breadcrumbs: Crumb[] }) {
  return (
    <header>
      <Breadcrumbs items={breadcrumbs} />
      <h1 className="text-2xl font-semibold md:text-3xl">{q ? `Search results for "${q}"` : "Search"}</h1>
    </header>
  );
}
