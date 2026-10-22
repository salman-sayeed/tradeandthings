// Up and down for lists whose order shows in the shop (ADMIN-UI.md 3.3). Pure, so the tests run
// in Node; each area's server action reads the siblings, calls this and writes the changes.

export type Ordered = { id: number; sortOrder: number };

/**
 * Moves one row up or down among its siblings and re-spaces everyone to 10, 20, 30… (equal or
 * crowded numbers would make a swap do nothing). Returns only the rows whose number changes.
 */
export function moveInOrder(rows: Ordered[], id: number, direction: "up" | "down"): Ordered[] {
  const sorted = [...rows].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
  const i = sorted.findIndex((r) => r.id === id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= sorted.length) return [];
  [sorted[i], sorted[j]] = [sorted[j]!, sorted[i]!];
  return sorted
    .map((r, index) => ({ id: r.id, sortOrder: (index + 1) * 10, before: r.sortOrder }))
    .filter((r) => r.sortOrder !== r.before)
    .map(({ id, sortOrder }) => ({ id, sortOrder }));
}
