import type { Metadata } from "next";
import { AddressList } from "@/features/account/components/AddressList";
import { deleteAddress, saveAddress, setDefaultAddress } from "@/features/account/server/addresses";
import { getAddresses } from "@/features/account/server/queries";
import { requireCustomer } from "@/features/account/server/session";
import { getDistricts } from "@/features/checkout/server/deliveryZones";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Addresses", robots: { index: false, follow: false } };

export default async function AccountAddressesPage() {
  const customer = await requireCustomer("/account/addresses");
  const [addresses, districts] = await Promise.all([getAddresses(), getDistricts()]);
  return (
    <section aria-labelledby="addresses-title" className="flex flex-col gap-4">
      <h2 id="addresses-title" className="text-xl font-semibold">Saved addresses</h2>
      <AddressList addresses={addresses} districts={districts} defaults={{ fullName: customer.name, phone: customer.phone }}
        saveAction={saveAddress} deleteAction={deleteAddress} setDefaultAction={setDefaultAddress} />
    </section>
  );
}
