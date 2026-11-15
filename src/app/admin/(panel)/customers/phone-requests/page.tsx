import { PhoneCall, UserSearch } from "lucide-react";
import { AccountCard } from "@/features/admin/customers/components/AccountCard";
import { PhoneRequestCard } from "@/features/admin/customers/components/PhoneRequestCard";
import { ReleasePhoneButton } from "@/features/admin/customers/components/ReleasePhoneButton";
import { accountQuerySchema } from "@/features/admin/customers/schemas";
import { releasePhone, reviewPhoneRequest } from "@/features/admin/customers/server/actions";
import { findAccounts, listPhoneRequests } from "@/features/admin/customers/server/queries";
import { EmptyState } from "@/features/admin/components/EmptyState";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { Toolbar } from "@/features/admin/components/Toolbar";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Phone numbers" };

// One place for phone disputes (docs/ADMIN.md 4.4). Admins and System Admins verify customers'
// phone change requests by calling the new number (ACCOUNT.md section 5). System Admins also find
// the account holding a squatted number and release it (AUTH.md section 9).
export default async function PhoneRequestsPage({ searchParams }: PageProps<"/admin/customers/phone-requests">) {
  const staff = await requireStaff();
  const isSystemAdmin = staff.roles.includes("system_admin");
  const q = accountQuerySchema.parse((await searchParams).q);
  const [requests, accounts] = await Promise.all([
    listPhoneRequests(),
    isSystemAdmin ? findAccounts(q) : Promise.resolve([]),
  ]);

  return (
    <>
      <PageHeader title="Phone numbers" breadcrumbs={[{ href: "/admin/customers", label: "Customers" }]}
        help="Phone numbers on customer accounts are not verified by SMS. Call the number before changing or releasing it." />

      <section aria-labelledby="requests-title" className="flex flex-col gap-3">
        <h2 id="requests-title" className="text-lg font-semibold">Change requests{requests.length ? ` (${requests.length})` : ""}</h2>
        {requests.length ? (
          <ul className="flex flex-col gap-3">
            {requests.map((r) => <PhoneRequestCard key={r.id} request={r} action={reviewPhoneRequest} />)}
          </ul>
        ) : (
          <EmptyState icon={PhoneCall} title="No open requests" text="Requests appear when a customer changes their phone in their account." />
        )}
      </section>

      {isSystemAdmin ? (
        <section aria-labelledby="release-title" className="mt-8 flex flex-col gap-3">
          <h2 id="release-title" className="text-lg font-semibold">Release a phone number</h2>
          <p className="text-sm text-text-muted">
            When someone registered with a number that is not theirs, find the account here. Release the number only after
            calling it and confirming the real owner. The account keeps its orders and must add a phone at its next visit.
          </p>
          <Toolbar search={{ name: "q", placeholder: "Phone, email or name", value: q, label: "Find an account" }}
            total={accounts.length} noun={["account", "accounts"]} />
          {q.length >= 3 ? (
            accounts.length ? (
              <ul className="flex flex-col gap-3">
                {accounts.map((a) => (
                  <AccountCard key={a.userId} account={a}>
                    {a.phone ? <ReleasePhoneButton userId={a.userId} phone={a.phone} name={a.name} action={releasePhone} /> : null}
                  </AccountCard>
                ))}
              </ul>
            ) : (
              <EmptyState icon={UserSearch} title="No account found" text="Search by the full or partial phone, the email or the name." />
            )
          ) : null}
        </section>
      ) : null}
    </>
  );
}
