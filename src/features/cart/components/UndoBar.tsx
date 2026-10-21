export type UndoBarProps = { name: string; onUndo: () => void };

/** "Removed · Undo" inside the drawer for 5 seconds (CART.md section 6). Presentational. */
export function UndoBar({ name, onUndo }: UndoBarProps) {
  return (
    <div role="status" className="flex items-center justify-between gap-3 bg-text px-4 py-2 text-sm text-on-dark">
      <span className="truncate">Removed · {name}</span>
      <button type="button" onClick={onUndo} className="min-h-11 shrink-0 font-semibold underline">Undo</button>
    </div>
  );
}
