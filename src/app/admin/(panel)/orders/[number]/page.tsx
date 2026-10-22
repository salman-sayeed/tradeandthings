import { notFound } from "next/navigation";
import { BlockForm } from "@/features/admin/blocklist/components/BlockForm";
import { UnblockButton } from "@/features/admin/blocklist/components/UnblockButton";
import { blockContact, unblockContact } from "@/features/admin/blocklist/server/actions";
import { findBlock } from "@/features/admin/blocklist/server/queries";
import { CopyButton } from "@/features/admin/components/CopyButton";
import { FormSection } from "@/features/admin/components/FormSection";
import { NoteForm } from "@/features/admin/components/NoteForm";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { StatusBadge } from "@/features/admin/components/StatusBadge";
import { TimeAgo } from "@/features/admin/components/TimeAgo";
import { CustomerBox } from "@/features/admin/orders/components/CustomerBox";
import { OrderActionBar } from "@/features/admin/orders/components/OrderActionBar";
import { OrderSummary } from "@/features/admin/orders/components/OrderSummary";
import { PaymentList } from "@/features/admin/orders/components/PaymentList";
import { RecordPaymentForm } from "@/features/admin/orders/components/RecordPaymentForm";
import { StatusActions } from "@/features/admin/orders/components/StatusActions";
import { StatusHistory } from "@/features/admin/orders/components/StatusHistory";
import { ORDER_NUMBER } from "@/features/admin/orders/schemas";
import { changeOrderStatus, recordOrderPayment, reviewOrderPayment, saveOrderNote } from "@/features/admin/orders/server/actions";
import { getOrder, getOrderOptions } from "@/features/admin/orders/server/queries";
import { paymentLabel, paymentTone, statusLabel, statusTone } from "@/features/admin/orders/status";
import { requireStaff } from "@/features/admin/server/session";

type Props = { params: Promise<{ number: string }> };

export async function generateMetadata({ params }: Props) {
  return { title: (await params).number };
}

// One order (docs/ADMIN.md 4.3, ADMIN-UI.md 4): no tabs, everything needed to decide on one
// page. Desktop: the work on the left, the customer and risk on the right. Phone: one column
// with the next move in a sticky bar.
export default async function AdminOrderPage({ params }: Props) {
  await requireStaff();
  const number = (await params).number.toUpperCase();
  if (!ORDER_NUMBER.test(number)) notFound();
  const [order, options] = await Promise.all([getOrder(number), getOrderOptions()]);
  if (!order) notFound();
  const [phoneBlock, ipBlock] = await Promise.all([findBlock("phone", order.phone), findBlock("ip", order.ip)]);
  const methods = Object.fromEntries(options.methods.map((m) => [m.code, m.label]));
  const closed = order.status === "cancelled" || order.status === "returned";

  return (
    <>
      <PageHeader
        title={order.orderNumber}
        breadcrumbs={[{ href: "/admin/orders", label: "Orders" }]}
        badges={
          <>
            <StatusBadge tone={statusTone(order.status)} label={statusLabel(order.status)} />
            <StatusBadge tone={paymentTone(order.paymentStatus)} label={`${order.paymentMethodLabel}: ${paymentLabel(order.paymentStatus)}`} />
            {order.channel !== "website" ? <StatusBadge label={order.channel} /> : null}
          </>
        }
        help={<>Placed <TimeAgo iso={order.placedAt} /></>}
      >
        <CopyButton value={order.orderNumber} label="Copy number" />
      </PageHeader>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-5">
          <FormSection title="Status" id="status">
            <StatusActions orderId={order.id} status={order.status} items={order.items} action={changeOrderStatus} />
          </FormSection>
          <div className="lg:hidden"><CustomerBox order={order} /></div>
          <OrderSummary order={order} />
          <FormSection title="Payment">
            <PaymentList payments={order.payments} methods={methods} review={reviewOrderPayment} />
            {order.dueAmount > 0 && !closed ? (
              <RecordPaymentForm orderId={order.id} due={order.dueAmount} defaultMethod={order.paymentMethod}
                methods={options.methods} action={recordOrderPayment} />
            ) : null}
          </FormSection>
          <FormSection title="History">
            <StatusHistory history={order.history} />
          </FormSection>
        </div>

        <aside className="flex min-w-0 flex-col gap-5">
          <div className="hidden lg:block"><CustomerBox order={order} /></div>
          <FormSection title="Admin note" help="Never shown to the customer.">
            <NoteForm label="Admin note" idName="orderId" idValue={order.id} defaultValue={order.adminNote} action={saveOrderNote} />
          </FormSection>
          <FormSection title="Block" help="Blocked phones and IPs cannot place website orders.">
            {phoneBlock ? (
              <div className="flex flex-wrap items-center gap-2 text-sm"><StatusBadge tone="danger" label="Phone blocked" /> {phoneBlock.reason}
                <UnblockButton id={phoneBlock.id} label="Unblock phone" action={unblockContact} /></div>
            ) : <BlockForm action={blockContact} preset={{ kind: "phone", value: order.phone, label: "phone" }} />}
            {order.ip ? (ipBlock ? (
              <div className="flex flex-wrap items-center gap-2 text-sm"><StatusBadge tone="danger" label="IP blocked" /> {ipBlock.reason}
                <UnblockButton id={ipBlock.id} label="Unblock IP" action={unblockContact} /></div>
            ) : <BlockForm action={blockContact} preset={{ kind: "ip", value: order.ip, label: "IP" }} />) : null}
          </FormSection>
        </aside>
      </div>
      <OrderActionBar status={order.status} />
    </>
  );
}
