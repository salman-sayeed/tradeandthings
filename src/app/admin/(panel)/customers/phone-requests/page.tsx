import { PhoneCall } from "lucide-react";
import { PhoneRequestCard } from "@/features/admin/customers/components/PhoneRequestCard";
import { reviewPhoneRequest } from "@/features/admin/customers/server/actions";
import { listPhoneRequests } from "@/features/admin/customers/server/queries";
import { EmptyState } from "@/features/admin/components/EmptyState";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Phone change requests" };

// Customers ask to change their account phone; there is no OTP, so staff call the new number
// and approve or reject it (docs/ADMIN.md 4.4, docs/layouts/ACCOUNT.md section 5).
export default async function PhoneRequestsPage() {
  await requireStaff();
  const requests = await listPhoneRequests();
  return (
    <>
      <PageHeader title="Phone change requests" breadcrumbs={[{ href: "/admin/customers", label: "Customers" }]}
        help="Call the new number and confirm it belongs to the customer before approving." />
      {requests.length ? (
        <ul className="flex flex-col gap-3">
          {requests.map((r) => <PhoneRequestCard key={r.id} request={r} action={reviewPhoneRequest} />)}
        </ul>
      ) : (
        <EmptyState icon={PhoneCall} title="No open requests" text="Requests appear when a customer changes their phone in their account." />
      )}
    </>
  );
}
