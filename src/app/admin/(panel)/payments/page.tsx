import { PageHeader } from "@/features/admin/components/PageHeader";
import { PaymentMethodForm } from "@/features/admin/payments/components/PaymentMethodForm";
import { savePaymentMethod } from "@/features/admin/payments/server/actions";
import { listPaymentMethods } from "@/features/admin/payments/server/queries";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Payments" };

// Payment methods and the bKash and bank details customers see (docs/ADMIN.md 4.10, CHECKOUT.md 6).
export default async function AdminPaymentsPage() {
  await requireStaff();
  const methods = await listPaymentMethods();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Payments" />
      <p className="text-sm text-text-muted">Customers see the instructions on their order page after choosing bKash or bank transfer.</p>
      {methods.map((m) => <PaymentMethodForm key={m.code} method={m} action={savePaymentMethod} />)}
    </div>
  );
}
