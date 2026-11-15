"use client";

import { useId, useState } from "react";
import { createPortal } from "react-dom";
import { Dialog } from "@/components/ui/Dialog";
import { buttonClass, dangerSolidButtonClass, inputClass, labelClass, primaryButtonClass } from "./classes";

export type ConfirmOptions = {
  title: string;
  body?: string;
  confirmLabel?: string;
  /** Red confirm button (deletes, log outs, cancels) */
  tone?: "danger" | "default";
  /** The person must type this word first (Log out all admins, delete a filter group) */
  typeToConfirm?: string;
  /** Keep the confirm button off until the extra fields are filled (a required reason) */
  confirmDisabled?: boolean;
};

type Props = ConfirmOptions & {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  /** Extra fields (a cancel reason); they must sit in a form via the form attribute */
  children?: React.ReactNode;
};

/**
 * Replaces window.confirm (ADMIN-UI.md 3.7). Focus starts on Cancel, Esc cancels. Rendered in a
 * portal so it still works when opened from inside a closed dropdown menu.
 */
export function ConfirmDialog({ open, title, body, confirmLabel = "Confirm", tone = "default", typeToConfirm, confirmDisabled = false, onConfirm, onCancel, children }: Props) {
  const titleId = useId();
  const [typed, setTyped] = useState("");
  if (!open) return null;
  const blocked = confirmDisabled || (!!typeToConfirm && typed.trim().toLowerCase() !== typeToConfirm.toLowerCase());
  const close = () => { setTyped(""); onCancel(); };

  return createPortal(
    <Dialog open={open} onClose={close} labelledBy={titleId} className="m-auto h-fit w-[min(92vw,440px)] rounded-lg shadow-popover">
      <div className="flex flex-col gap-4 p-5">
        <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
        {body ? <p className="text-sm text-text-muted">{body}</p> : null}
        {children}
        {typeToConfirm ? (
          <label className={labelClass}>
            Type {typeToConfirm} to confirm
            <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" className={inputClass} />
          </label>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button type="button" autoFocus onClick={close} className={buttonClass}>Cancel</button>
          <button
            type="button"
            disabled={blocked}
            onClick={() => { setTyped(""); onConfirm(); }}
            className={tone === "danger" ? dangerSolidButtonClass : primaryButtonClass}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Dialog>,
    document.body,
  );
}
