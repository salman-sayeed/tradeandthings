import { notFound } from "next/navigation";
import { BlockForm } from "@/features/admin/blocklist/components/BlockForm";
import { UnblockButton } from "@/features/admin/blocklist/components/UnblockButton";
import { blockContact, unblockContact } from "@/features/admin/blocklist/server/actions";
import { findBlock } from "@/features/admin/blocklist/server/queries";
import { NoteForm } from "@/features/admin/components/NoteForm";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { CustomerBox } from "@/features/admin/orders/components/CustomerBox";
import { OrderSummary } from "@/features/admin/orders/components/OrderSummary";
import { PaymentList } from "@/features/admin/orders/components/PaymentList";
import { RecordPaymentForm } from "@/features/admin/orders/components/RecordPaymentForm";
import { StatusActions } from "@/features/admin/orders/components/StatusActions";
import { StatusHistory } from "@/features/admin/orders/components/StatusHistory";
import { ORDER_NUMBER } from "@/features/admin/orders/schemas";
import { changeOrderStatus, recordOrderPayment, reviewOrderPayment, saveOrderNote } from "@/features/admin/orders/server/actions";
import { getOrder, getOrderOptions } from "@/features/admin/orders/server/queries";
import { paymentLabel, statusLabel } from "@/features/admin/orders/status";
import { requireStaff } from "@/features/admin/server/session";

type Props = { params: Promise<{ number: string }> };

export async function generateMetadata({ params }: Props) {
  return { title: (await params).number };
}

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
    <div className="flex flex-col gap-6">
      <PageHeader title={order.orderNumber} breadcrumbs={[{ href: "/admin/orders", label: "Orders" }]}>
        <span className="text-sm">
          <strong>{statusLabel(order.status)}</strong> · {order.paymentMethodLabel} · {paymentLabel(order.paymentStatus)}
          {order.channel !== "website" ? ` · ${order.channel}` : ""}
        </span>
      </PageHeader>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Status</h2>
        <StatusActions orderId={order.id} status={order.status} items={order.items} action={changeOrderStatus} />
      </section>

      <CustomerBox order={order} />
      <OrderSummary order={order} />

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Payment</h2>
        <PaymentList payments={order.payments} methods={methods} review={reviewOrderPayment} />
        {order.dueAmount > 0 && !closed ? (
          <RecordPaymentForm orderId={order.id} due={order.dueAmount} defaultMethod={order.paymentMethod}
            methods={options.methods} action={recordOrderPayment} />
        ) : null}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Block</h2>
        {phoneBlock ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">Phone blocked: {phoneBlock.reason}
            <UnblockButton id={phoneBlock.id} label="Unblock phone" action={unblockContact} /></div>
        ) : <BlockForm action={blockContact} preset={{ kind: "phone", value: order.phone, label: "phone" }} />}
        {order.ip ? (ipBlock ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">IP blocked: {ipBlock.reason}
            <UnblockButton id={ipBlock.id} label="Unblock IP" action={unblockContact} /></div>
        ) : <BlockForm action={blockContact} preset={{ kind: "ip", value: order.ip, label: "IP" }} />) : null}
      </section>

      <section className="flex flex-col gap-2">
        <NoteForm label="Admin note (never shown to the customer)" idName="orderId" idValue={order.id}
          defaultValue={order.adminNote} action={saveOrderNote} />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">History</h2>
        <StatusHistory history={order.history} />
      </section>
    </div>
  );
}
