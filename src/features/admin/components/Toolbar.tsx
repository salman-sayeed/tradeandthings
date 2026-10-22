import { Search, X } from "lucide-react";
import Link from "next/link";
import { AutoSubmit } from "./AutoSubmit";
import { iconButtonClass, inputClass, labelClass } from "./classes";
import { FiltersToggle } from "./FiltersToggle";

export type Filter = {
  name: string;
  label: string;
  /** Options with a group show under an <optgroup> of that name */
  options: { value: string; label: string; group?: string }[];
  value: string;
  /** A date picker instead of a select (options then only label the chip) */
  kind?: "select" | "date";
  /** The value that means "no filter" (shown as no chip); default "" */
  empty?: string;
};

type Props = {
  search?: { name: string; placeholder: string; value: string; label?: string };
  filters?: Filter[];
  sort?: Filter;
  total: number;
  /** "order" -> "61 orders" */
  noun: [singular: string, plural: string];
  /** Parameters kept on every submit and chip link (the tab) */
  keep?: Record<string, string>;
};

const hrefWith = (params: Record<string, string>) => `?${new URLSearchParams(Object.entries(params).filter(([, v]) => v !== ""))}`;

/**
 * Search, filters and sort above a list (ADMIN-UI.md 3.4). A plain GET form: everything is in
 * the URL, works without JavaScript, and any change starts again at page 1.
 */
export function Toolbar({ search, filters = [], sort, total, noun, keep = {} }: Props) {
  const current: Record<string, string> = { ...keep };
  if (search?.value) current[search.name] = search.value;
  for (const f of [...filters, ...(sort ? [sort] : [])]) if (f.value !== (f.empty ?? "")) current[f.name] = f.value;
  const chips = filters.filter((f) => f.value !== (f.empty ?? ""));
  const without = (name: string) => {
    const next = { ...current };
    delete next[name];
    return hrefWith(next);
  };
  const select = (f: Filter) => f.kind === "date" ? (
    <label key={f.name} className={`${labelClass} md:w-44`}>
      {f.label}
      <input type="date" name={f.name} defaultValue={/^\d{4}-\d{2}-\d{2}$/.test(f.value) ? f.value : ""} className={inputClass} />
    </label>
  ) : (
    <label key={f.name} className={`${labelClass} md:w-44`}>
      {f.label}
      <select name={f.name} defaultValue={f.value} className={inputClass}>
        {f.options.filter((o) => !o.group).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        {[...new Set(f.options.map((o) => o.group).filter(Boolean))].map((group) => (
          <optgroup key={group} label={group}>
            {f.options.filter((o) => o.group === group).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </optgroup>
        ))}
      </select>
    </label>
  );

  return (
    <div className="flex flex-col gap-3">
      <form method="get" role="search" className="flex flex-wrap items-end gap-3">
        {Object.entries(keep).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
        {search ? (
          <label className={`${labelClass} min-w-0 flex-1 md:min-w-64`}>
            <span className="sr-only">{search.label ?? "Search"}</span>
            <span className="relative flex">
              <Search aria-hidden size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input name={search.name} type="search" defaultValue={search.value} placeholder={search.placeholder} maxLength={80}
                className={`${inputClass} pl-10`} />
            </span>
          </label>
        ) : null}
        {filters.length || sort ? (
          <FiltersToggle active={chips.length}>
            {filters.map(select)}
            {sort ? select(sort) : null}
          </FiltersToggle>
        ) : null}
        <button type="submit" className="sr-only focus:not-sr-only">Apply</button>
        <AutoSubmit />
      </form>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-text-muted">{total} {total === 1 ? noun[0] : noun[1]}</span>
        {chips.map((f) => (
          <Link key={f.name} href={without(f.name)} scroll={false}
            className="inline-flex min-h-8 items-center gap-1 rounded-full border border-border bg-bg pl-3 pr-2 text-xs hover:bg-bg-subtle">
            {f.label}: {f.options.find((o) => o.value === f.value)?.label ?? f.value}
            <X aria-hidden size={14} />
            <span className="sr-only">Remove filter</span>
          </Link>
        ))}
        {chips.length > 1 || (chips.length && search?.value) ? (
          <Link href={hrefWith(keep)} scroll={false} className="text-xs font-medium text-accent-text underline">Clear all</Link>
        ) : null}
        {search?.value && !chips.length ? (
          <Link href={without(search.name)} scroll={false} aria-label="Clear search" className={`${iconButtonClass} size-8!`}>
            <X aria-hidden size={14} />
          </Link>
        ) : null}
      </div>
    </div>
  );
}
