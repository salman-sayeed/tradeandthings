"use client";

import { Phone } from "lucide-react";
import { useState, useTransition } from "react";
import { AuthField } from "@/features/auth/components/AuthField";
import { FormAlert } from "@/features/auth/components/FormAlert";
import { SubmitButton } from "@/features/auth/components/SubmitButton";
import { useAuthForm } from "@/features/auth/components/useAuthForm";
import { phoneRequestSchema } from "../schemas";
import type { AccountFormState, PhoneRequestView } from "../types";

type Props = {
  phone: string;
  request: PhoneRequestView | null;
  requestAction: (prev: AccountFormState, formData: FormData) => Promise<AccountFormState>;
  cancelAction: () => Promise<void>;
};

/**
 * Phone number (ACCOUNT.md section 5): no OTP, so a change is a request that staff verify by
 * calling the new number. The current phone stays in use until they approve it.
 */
export function PhoneChangeCard({ phone, request, requestAction, cancelAction }: Props) {
  const [open, setOpen] = useState(false);
  const [cancelling, startCancel] = useTransition();
  const form = useAuthForm(requestAction, phoneRequestSchema);
  const sent = !!form.state.done && !form.pending;

  return (
    <div className="flex flex-col gap-3">
      <p>Current phone: <span className="font-semibold">{phone}</span></p>
      {request?.status === "pending" ? (
        <div className="flex flex-col gap-2 rounded-sm bg-warning-subtle p-3 text-sm">
          <p>Waiting for verification: <span className="font-semibold">{request.newPhone}</span>. Our team will call this number to confirm it.</p>
          <button type="button" disabled={cancelling} onClick={() => startCancel(() => cancelAction())}
            className="min-h-11 self-start rounded-sm border border-text px-3 hover:bg-bg disabled:opacity-60">
            Cancel request
          </button>
        </div>
      ) : (
        <>
          {request?.status === "rejected" && !sent ? (
            <FormAlert tone="error">
              We could not verify {request.newPhone}.{request.note ? ` ${request.note}` : ""} You can send a new request.
            </FormAlert>
          ) : null}
          {open ? (
            <form onSubmit={form.onSubmit} noValidate className="flex flex-col gap-3">
              {form.state.error ? <FormAlert tone="error">{form.state.error}</FormAlert> : null}
              <AuthField id="new-phone" name="phone" label="New phone number" placeholder="New phone number" icon={Phone}
                type="tel" inputMode="tel" autoComplete="tel" maxLength={20} error={form.errors.phone}
                hint="We will call this number before we change it." />
              <SubmitButton pending={form.pending}>Send request</SubmitButton>
            </form>
          ) : (
            <button type="button" onClick={() => setOpen(true)}
              className="min-h-11 self-start rounded-sm border border-text px-4 hover:bg-bg-subtle">
              Change phone
            </button>
          )}
        </>
      )}
    </div>
  );
}
