// Shown at once while an admin page loads (ADMIN-UI.md section 1): grey blocks in a list page's shape.
export default function AdminLoading() {
  const block = "skeleton rounded-md bg-neutral-subtle";
  return (
    <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-6">
      <div className={`${block} h-8 w-48`} />
      <div className={`${block} h-10 w-full max-w-lg`} />
      <div className="flex flex-col gap-px overflow-hidden rounded-md border border-border bg-border">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 bg-bg p-4">
            <div className={`${block} h-12 w-10`} />
            <div className="flex flex-1 flex-col gap-2">
              <div className={`${block} h-4 w-1/3`} />
              <div className={`${block} h-3 w-1/5`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
