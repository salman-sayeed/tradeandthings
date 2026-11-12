"use client";

import { MapPin, Plus } from "lucide-react";
import { useCallback, useId, useState, useTransition } from "react";
import { Dialog } from "@/components/ui/Dialog";
import type { DistrictOption } from "@/features/checkout/types";
import { MAX_ADDRESSES } from "../schemas";
import type { AccountFormState, SavedAddress } from "../types";
import { AddressCard } from "./AddressCard";
import { AddressForm } from "./AddressForm";
import { EmptyState } from "./EmptyState";

type Props = {
  addresses: SavedAddress[];
  districts: DistrictOption[];
  defaults: { fullName: string; phone: string };
  saveAction: (prev: AccountFormState, formData: FormData) => Promise<AccountFormState>;
  deleteAction: (id: number) => Promise<{ ok: boolean }>;
  setDefaultAction: (id: number) => Promise<{ ok: boolean }>;
};

/** /account/addresses (ACCOUNT.md section 6): cards, add and edit in a modal or bottom sheet. */
export function AddressList({ addresses, districts, defaults, saveAction, deleteAction, setDefaultAction }: Props) {
  const [editing, setEditing] = useState<SavedAddress | "new" | null>(null);
  const [pending, start] = useTransition();
  const titleId = useId();
  const close = useCallback(() => setEditing(null), []);
  const full = addresses.length >= MAX_ADDRESSES;

  const remove = (a: SavedAddress) => {
    if (!window.confirm(`Delete the address "${a.label}"?`)) return;
    start(async () => void (await deleteAction(a.id)));
  };

  return (
    <div className="flex flex-col gap-4">
      {addresses.length ? (
        <ul className="grid gap-4 md:grid-cols-2">
          {addresses.map((a) => (
            <AddressCard key={a.id} address={a} busy={pending} onEdit={() => setEditing(a)} onDelete={() => remove(a)}
              onSetDefault={() => start(async () => void (await setDefaultAction(a.id)))} />
          ))}
        </ul>
      ) : (
        <EmptyState icon={MapPin} title="No saved addresses yet">
          <p className="text-sm text-text-muted">Save up to {MAX_ADDRESSES} addresses and pick them at checkout with one click.</p>
        </EmptyState>
      )}
      {full ? (
        <p className="text-sm text-text-muted">You can save up to {MAX_ADDRESSES} addresses. Delete or edit one.</p>
      ) : (
        <button type="button" onClick={() => setEditing("new")}
          className="flex min-h-11 items-center gap-2 self-start rounded-sm bg-accent px-4 font-semibold text-on-accent hover:bg-primary">
          <Plus size={18} aria-hidden /> Add address
        </button>
      )}
      <Dialog open={editing !== null} onClose={close} labelledBy={titleId}
        className="mb-0 mt-auto max-h-[90dvh] w-full rounded-t-lg md:m-auto md:w-[560px] md:rounded-lg">
        <div className="flex flex-col gap-4 overflow-y-auto p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 id={titleId} className="text-lg font-semibold">{editing === "new" ? "Add address" : "Edit address"}</h2>
            <button type="button" onClick={close} className="min-h-11 px-2 text-sm underline">Close</button>
          </div>
          {editing ? (
            <AddressForm action={saveAction} districts={districts} address={editing === "new" ? null : editing}
              defaults={defaults} onDone={close} />
          ) : null}
        </div>
      </Dialog>
    </div>
  );
}
