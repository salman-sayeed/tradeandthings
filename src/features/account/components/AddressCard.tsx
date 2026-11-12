import type { SavedAddress } from "../types";

type Props = {
  address: SavedAddress;
  busy: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onSetDefault: () => void;
};

/** One saved address (ACCOUNT.md section 6). */
export function AddressCard({ address: a, busy, onEdit, onDelete, onSetDefault }: Props) {
  const button = "min-h-11 rounded-sm border border-border px-3 text-sm hover:bg-bg-subtle disabled:opacity-60";
  return (
    <li className="flex flex-col gap-3 rounded-md border border-border p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="break-words font-semibold">{a.label}</p>
        {a.isDefault ? <span className="rounded-full bg-success-subtle px-2.5 py-0.5 text-xs font-semibold">Default</span> : null}
      </div>
      <div className="text-sm">
        <p>{a.fullName} · {a.phone}</p>
        <p className={a.address ? "break-words" : "text-text-muted"}>{a.address ?? "No street address"}</p>
        <p>{a.areaName}, {a.districtName}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {!a.isDefault ? <button type="button" disabled={busy} onClick={onSetDefault} className={button}>Set default</button> : null}
        <button type="button" disabled={busy} onClick={onEdit} className={button}>Edit</button>
        <button type="button" disabled={busy} onClick={onDelete} className={`${button} text-danger`}>Delete</button>
      </div>
    </li>
  );
}
