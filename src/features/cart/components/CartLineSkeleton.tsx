/** Placeholder line while live data loads: same height as a line, so nothing jumps. */
export function CartLineSkeleton() {
  return (
    <li aria-hidden className="flex gap-3 border-b border-border py-4">
      <span className="block aspect-[4/5] w-16 shrink-0 animate-pulse rounded-sm bg-bg-subtle" />
      <span className="flex flex-1 flex-col gap-2">
        <span className="h-4 w-3/4 animate-pulse rounded-sm bg-bg-subtle" />
        <span className="h-3 w-1/4 animate-pulse rounded-sm bg-bg-subtle" />
        <span className="h-4 w-1/2 animate-pulse rounded-sm bg-bg-subtle" />
        <span className="h-11 w-32 animate-pulse rounded-sm bg-bg-subtle" />
      </span>
    </li>
  );
}
