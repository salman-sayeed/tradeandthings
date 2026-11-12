"use client";

import { Mail, User } from "lucide-react";
import Link from "next/link";
import { AuthField } from "@/features/auth/components/AuthField";
import { FormAlert } from "@/features/auth/components/FormAlert";
import { SubmitButton } from "@/features/auth/components/SubmitButton";
import { useAuthForm } from "@/features/auth/components/useAuthForm";
import { nameSchema } from "../schemas";
import type { AccountFormState } from "../types";
import { AccountAvatar } from "./AccountAvatar";

type Props = {
  action: (prev: AccountFormState, formData: FormData) => Promise<AccountFormState>;
  name: string;
  email: string;
  /** WhatsApp link from config/site.ts, for "contact us" */
  whatsappUrl: string;
};

/** Your details (ACCOUNT.md section 5): the name is editable, the email is not (owner). */
export function ProfileForm({ action, name, email, whatsappUrl }: Props) {
  const form = useAuthForm(action, nameSchema);
  return (
    <form onSubmit={form.onSubmit} noValidate className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <AccountAvatar size={48} />
        <p className="text-sm text-text-muted">Everyone gets the same picture; uploads are not available.</p>
      </div>
      {form.state.error ? <FormAlert tone="error">{form.state.error}</FormAlert> : null}
      {form.state.done && !form.pending ? <FormAlert tone="success">{form.state.done}</FormAlert> : null}
      <AuthField id="profile-name" name="fullName" label="Full name" placeholder="Full name" icon={User}
        autoComplete="name" defaultValue={name} maxLength={80} error={form.errors.fullName} />
      <AuthField id="profile-email" name="email" label="Email" icon={Mail} value={email} readOnly aria-readonly
        className="min-w-0 flex-1 bg-transparent px-3 py-2 text-base text-text-muted outline-none" />
      <p className="text-xs text-text-muted">
        Email cannot be changed. <Link href={whatsappUrl} target="_blank" rel="noopener" className="underline">Contact us</Link> if you need help.
      </p>
      <SubmitButton pending={form.pending}>Save changes</SubmitButton>
    </form>
  );
}
