"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { FormAlert } from "@/features/auth/components/FormAlert";
import { PasswordInput } from "@/features/auth/components/PasswordInput";
import { useAuthForm } from "@/features/auth/components/useAuthForm";
import { LoaderCircle } from "lucide-react";
import { deleteAccountSchema } from "../schemas";
import type { AccountFormState } from "../types";

type Props = { action: (prev: AccountFormState, formData: FormData) => Promise<AccountFormState> };

/**
 * Delete my account (ACCOUNT.md section 8). The dialog says plainly that the shop keeps the
 * orders and details (Privacy Policy) and that a new registration starts fresh.
 */
export function DeleteAccountCard({ action }: Props) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const form = useAuthForm(action, deleteAccountSchema);
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-text-muted">Closes your account and logs you out. This cannot be undone.</p>
      <button type="button" onClick={() => setOpen(true)}
        className="min-h-11 self-start rounded-sm border border-danger px-4 font-semibold text-danger hover:bg-danger-subtle">
        Delete my account
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} labelledBy={titleId}
        className="mb-0 mt-auto max-h-[90dvh] w-full rounded-t-lg md:m-auto md:w-[480px] md:rounded-lg">
        <form onSubmit={form.onSubmit} noValidate className="flex flex-col gap-4 overflow-y-auto p-5">
          <h2 id={titleId} className="text-lg font-semibold">Delete your account?</h2>
          <p className="text-sm">
            Your account will be closed and you will be logged out. We keep your orders and details as described in our{" "}
            <Link href="/privacy" target="_blank" className="underline">Privacy Policy</Link>, for legal and fraud-prevention reasons.
            If you register again, your old orders will not appear.
          </p>
          {form.state.error ? <FormAlert tone="error">{form.state.error}</FormAlert> : null}
          <PasswordInput id="delete-current" name="current" label="Current password" placeholder="Current password"
            autoComplete="current-password" error={form.errors.current} />
          <label className="flex min-h-11 items-start gap-2 text-sm">
            <input type="checkbox" name="confirm" className="mt-1 h-4 w-4 accent-danger"
              aria-invalid={form.errors.confirm ? true : undefined} />
            <span>I understand my account cannot be restored.</span>
          </label>
          {form.errors.confirm ? <p className="text-sm text-danger">{form.errors.confirm}</p> : null}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="min-h-11 rounded-sm border border-text px-4 hover:bg-bg-subtle">
              Keep my account
            </button>
            <button type="submit" disabled={form.pending}
              className="flex min-h-11 items-center gap-2 rounded-sm bg-danger px-4 font-semibold text-on-price disabled:opacity-60">
              {form.pending ? <LoaderCircle size={18} aria-hidden className="animate-spin" /> : null}
              Delete my account
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
