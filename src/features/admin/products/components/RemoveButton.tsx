type Props = { removed: boolean; action: () => Promise<void> };

/** Soft delete or restore (SPEC section 11). Removed products stay in the database and in orders. */
export function RemoveButton({ removed, action }: Props) {
  return (
    <form action={action}>
      <button type="submit" className={`rounded-sm border px-4 py-2 text-sm ${removed ? "border-border" : "border-danger text-danger"}`}>
        {removed ? "Restore to shop" : "Remove from shop"}
      </button>
    </form>
  );
}
