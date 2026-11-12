import type { Metadata } from "next";
import { AccountOverview } from "@/features/account/components/AccountOverview";
import { getAccountOrders, getPhoneRequest } from "@/features/account/server/queries";
import { requireCustomer } from "@/features/account/server/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My account", robots: { index: false, follow: false } };

export default async function AccountPage() {
  const customer = await requireCustomer("/account");
  const [orders, request] = await Promise.all([getAccountOrders(1), getPhoneRequest()]);
  return (
    <AccountOverview
      profile={{ name: customer.name, email: customer.email, phone: customer.phone }}
      recentOrders={orders.rows.slice(0, 3)}
      pendingPhone={request?.status === "pending" ? request.newPhone : null}
    />
  );
}
