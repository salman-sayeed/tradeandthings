import type { Metadata } from "next";
import { DeleteAccountCard } from "@/features/account/components/DeleteAccountCard";
import { GooglePasswordNote } from "@/features/account/components/GooglePasswordNote";
import { PasswordForm } from "@/features/account/components/PasswordForm";
import { PhoneChangeCard } from "@/features/account/components/PhoneChangeCard";
import { ProfileForm } from "@/features/account/components/ProfileForm";
import { deleteAccount } from "@/features/account/server/deleteAccount";
import { cancelPhoneChange, changePassword, requestPhoneChange, updateName } from "@/features/account/server/profile";
import { getPhoneRequest } from "@/features/account/server/queries";
import { requireCustomer } from "@/features/account/server/session";
import { whatsappHref } from "@/features/layout/links";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Profile", robots: { index: false, follow: false } };

const card = "flex flex-col gap-4 rounded-md border border-border p-4";

export default async function AccountProfilePage() {
  const customer = await requireCustomer("/account/profile");
  const request = await getPhoneRequest();
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <section aria-labelledby="details-title" className={card}>
        <h2 id="details-title" className="text-lg font-semibold">Your details</h2>
        <ProfileForm action={updateName} name={customer.name} email={customer.email} whatsappUrl={whatsappHref} />
      </section>
      <section aria-labelledby="phone-title" className={card}>
        <h2 id="phone-title" className="text-lg font-semibold">Phone number</h2>
        <PhoneChangeCard phone={customer.phone} request={request} requestAction={requestPhoneChange} cancelAction={cancelPhoneChange} />
      </section>
      <section aria-labelledby="password-title" className={card}>
        <h2 id="password-title" className="text-lg font-semibold">Change password</h2>
        {customer.hasPassword ? null : <GooglePasswordNote email={customer.email} />}
        <PasswordForm action={changePassword} />
      </section>
      <section aria-labelledby="delete-title" className={`${card} border-danger`}>
        <h2 id="delete-title" className="text-lg font-semibold">Delete account</h2>
        {customer.hasPassword ? null : <GooglePasswordNote email={customer.email} />}
        <DeleteAccountCard action={deleteAccount} />
      </section>
    </div>
  );
}
