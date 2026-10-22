type Props = { formId: string; value?: string | number; label: string; selectAll?: boolean };

/** A row's tick box for bulk actions, or the header box that ticks the whole page (BulkBar reacts to both). */
export function BulkCheckbox({ formId, value, label, selectAll = false }: Props) {
  return (
    <label className="relative z-10 flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md hover:bg-bg-subtle">
      <input type="checkbox" form={formId} name={selectAll ? undefined : "ids"} value={value} data-select-all={selectAll ? "" : undefined}
        className="size-4 accent-[var(--color-accent-text)]" />
      <span className="sr-only">{label}</span>
    </label>
  );
}
