/** Loading placeholder with the card's dimensions (client-loaded lists only). */
export function ProductCardSkeleton() {
  return (
    <div aria-hidden className="flex flex-col overflow-hidden rounded-md border border-border bg-bg">
      <div className="aspect-[4/5] bg-bg-subtle" />
      <div className="flex flex-col gap-2 p-2 md:p-3">
        <div className="h-7 w-1/2 rounded-sm bg-bg-subtle" />
        <div className="h-10 rounded-sm bg-bg-subtle" />
        <div className="h-11 rounded-md bg-bg-subtle" />
      </div>
    </div>
  );
}
