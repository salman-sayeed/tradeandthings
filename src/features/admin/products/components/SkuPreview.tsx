type Props = { skus: string[]; note: string | null };

/** The SKUs the database will create on save (docs/SKU.md section 8). */
export function SkuPreview({ skus, note }: Props) {
  return (
    <section aria-label="SKUs" className="flex flex-col gap-1 rounded-sm bg-bg-subtle p-3 text-sm">
      <h2 className="font-semibold">SKUs to be created</h2>
      {skus.length ? (
        <ul>{skus.map((sku) => <li key={sku}>{sku}</li>)}</ul>
      ) : (
        <p className="text-text-muted">None: choose the category, colour and new sizes.</p>
      )}
      {note ? <p className="text-xs text-text-muted">{note}</p> : null}
    </section>
  );
}
