import { FileText, Pencil, Plus, SlidersHorizontal, TicketPercent, Truck, Wallet } from "lucide-react";
import { BulkBar } from "@/features/admin/components/BulkBar";
import { CopyButton } from "@/features/admin/components/CopyButton";
import { DataList } from "@/features/admin/components/DataList";
import { EditPanel } from "@/features/admin/components/EditPanel";
import { FormSection } from "@/features/admin/components/FormSection";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { Pager } from "@/features/admin/components/Pager";
import type { StatusBadgeProps } from "@/features/admin/components/StatusBadge";
import { activeTab, Tabs } from "@/features/admin/components/Tabs";
import { TimeAgo } from "@/features/admin/components/TimeAgo";
import { Toolbar } from "@/features/admin/components/Toolbar";
import { getContentPages, type ContentPageRow } from "@/features/admin/content/server/page-queries";
import { CouponForm } from "@/features/admin/coupons/components/CouponForm";
import { couponState, listQuerySchema as couponQuerySchema } from "@/features/admin/coupons/schemas";
import { saveCoupon, setCouponActive, setCouponsActive } from "@/features/admin/coupons/server/actions";
import { getCoupon, listCoupons, PAGE_SIZE, type CouponRow } from "@/features/admin/coupons/server/queries";
import { CityThanasForm } from "@/features/admin/delivery/components/CityThanasForm";
import { ZoneForm } from "@/features/admin/delivery/components/ZoneForm";
import { saveCityThanas, saveZone } from "@/features/admin/delivery/server/actions";
import { getDeliverySettings, type ZoneRow } from "@/features/admin/delivery/server/queries";
import { PaymentMethodForm } from "@/features/admin/payments/components/PaymentMethodForm";
import { hasPlaceholder } from "@/features/admin/payments/schemas";
import { savePaymentMethod } from "@/features/admin/payments/server/actions";
import { listPaymentMethods, type PaymentMethodRow } from "@/features/admin/payments/server/queries";
import { requireStaff } from "@/features/admin/server/session";
import { SellingSettingsForm } from "@/features/admin/settings/components/SellingSettingsForm";
import { saveSellingSettings } from "@/features/admin/settings/server/actions";
import { getSellingSettings } from "@/features/admin/settings/server/queries";
import { formatDate } from "@/lib/format-date";
import { formatPrice } from "@/lib/format-price";

export const metadata = { title: "Settings" };

const TABS = ["general", "delivery", "payments", "coupons", "content"] as const;
const COUPON_BULK = "coupons-bulk";
const STATE_BADGE: Record<ReturnType<typeof couponState>, StatusBadgeProps> = {
  active: { tone: "success", label: "Active" }, scheduled: { tone: "warning", label: "Scheduled" },
  expired: { label: "Expired" }, disabled: { label: "Disabled" },
};
const discount = (c: CouponRow) =>
  c.type === "percent" ? `${c.value}% off${c.maxDiscount ? `, up to ${formatPrice(c.maxDiscount)}` : ""}` : `${formatPrice(c.value)} off`;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Store settings in one place (docs/ADMIN.md 4.9 and 4.10, ADMIN-UI.md 4, owner Oct 22): General,
// Delivery, Payments, Coupons and Content pages as tabs. Each tab loads only its own data; small
// items open in a side panel (?edit= / ?new=1).
export default async function AdminSettingsPage({ searchParams }: Props) {
  await requireStaff();
  const params = await searchParams;
  const tab = activeTab(params.tab, TABS);
  const edit = typeof params.edit === "string" ? params.edit : null;
  const base = tab === "general" ? "/admin/settings" : `/admin/settings?tab=${tab}`;
  const withParam = (key: string, value: string | number) => `${base}${base.includes("?") ? "&" : "?"}${key}=${value}`;

  const tabs = (
    <Tabs label="Settings sections" active={tab} hrefFor={(k) => (k === "general" ? "/admin/settings" : `/admin/settings?tab=${k}`)}
      tabs={[
        { key: "general", label: "General", icon: SlidersHorizontal },
        { key: "delivery", label: "Delivery", icon: Truck },
        { key: "payments", label: "Payments", icon: Wallet },
        { key: "coupons", label: "Coupons", icon: TicketPercent },
        { key: "content", label: "Content pages", icon: FileText },
      ]} />
  );

  if (tab === "general") {
    const values = await getSellingSettings();
    return (
      <>
        <PageHeader title="Settings" help="Order limits, unpaid-order expiry, the low-stock level and the checkout protections. Hero slider settings are on Home content." />
        {tabs}
        <SellingSettingsForm values={values} action={saveSellingSettings} />
      </>
    );
  }

  if (tab === "delivery") {
    const { zones, cityZone, dhakaAreas } = await getDeliverySettings();
    const editing = zones.find((z) => String(z.id) === edit);
    return (
      <>
        <PageHeader title="Settings" help="Two zones: Inside Dhaka city and everywhere else. Checkout prices delivery live from these." />
        {tabs}
        <DataList<ZoneRow>
          rows={zones} rowKey={(z) => z.id} caption="Delivery zones" titleLabel="Zone"
          title={(z) => ({ text: z.name, href: withParam("edit", z.id), meta: z.isDefault ? "Every area not ticked below" : "The ticked Dhaka thanas" })}
          columns={[
            { key: "charge", label: "Charge", render: (z) => formatPrice(z.charge), align: "end", onCard: true },
            { key: "free", label: "Free over", render: (z) => (z.freeOver ? formatPrice(z.freeOver) : "Never"), align: "end", onCard: true },
          ]}
          actions={(z) => [{ label: "Edit", icon: Pencil, href: withParam("edit", z.id) }]}
          empty={{ icon: Truck, title: "No delivery zones" }}
        />
        <FormSection title="Dhaka city thanas" help="Match the courier's own “Inside Dhaka” list: the courier charges the shop by its list. The rest of Dhaka district is outside.">
          {cityZone && dhakaAreas?.length ? (
            <CityThanasForm zoneName={cityZone.name} areas={dhakaAreas} action={saveCityThanas} />
          ) : (
            <p className="text-sm text-warning">The Dhaka district and its areas are not in the database yet, so there is nothing to tick.</p>
          )}
        </FormSection>
        {editing ? (
          <EditPanel title={editing.name} closeHref={base}><ZoneForm zone={editing} action={saveZone} afterSave={base} /></EditPanel>
        ) : null}
      </>
    );
  }

  if (tab === "payments") {
    const methods = await listPaymentMethods();
    const editing = methods.find((m) => m.code === edit);
    return (
      <>
        <PageHeader title="Settings" help="Customers see the instructions on their order page after choosing bKash or bank transfer. At least one method stays on." />
        {tabs}
        <DataList<PaymentMethodRow>
          rows={methods} rowKey={(m) => m.code} caption="Payment methods" titleLabel="Method"
          title={(m) => ({ text: m.label, href: withParam("edit", m.code), meta: m.needsPaymentProof ? "Customer sends a TrxID or reference" : "No payment step" })}
          badges={(m) => [
            m.enabled ? { tone: "success", label: "On" } : { label: "Off" },
            ...(hasPlaceholder(m.instructions) ? [{ tone: "warning" as const, label: "Placeholder details" }] : []),
          ]}
          columns={[{ key: "order", label: "Order", render: (m) => m.sortOrder, align: "end", hideBelow: "lg" }]}
          actions={(m) => [{ label: "Edit", icon: Pencil, href: withParam("edit", m.code) }]}
          empty={{ icon: Wallet, title: "No payment methods" }}
        />
        {editing ? (
          <EditPanel title={editing.label} closeHref={base}>
            {hasPlaceholder(editing.instructions) ? (
              <p className="mb-4 rounded-md bg-warning-subtle px-3 py-2 text-sm">These instructions still hold placeholder account details. Replace them before launch.</p>
            ) : null}
            <PaymentMethodForm method={editing} action={savePaymentMethod} afterSave={base} />
          </EditPanel>
        ) : null}
      </>
    );
  }

  if (tab === "coupons") {
    const query = couponQuerySchema.parse(params);
    const [{ rows, total }, editing] = await Promise.all([
      listCoupons(query.page, query.q, query.state),
      edit && edit !== "new" && Number(edit) > 0 ? getCoupon(Number(edit)) : null,
    ]);
    const keep = { tab: "coupons" };
    const current = { ...keep, q: query.q, state: query.state === "active" ? "" : query.state };
    const href = (page: number) => `/admin/settings?${new URLSearchParams(Object.entries({ ...current, page: String(page) }).filter(([, v]) => v))}`;
    return (
      <>
        <PageHeader title="Settings" help="Coupon codes for checkout. Coupons are disabled, never deleted: past orders keep their uses."
          action={{ href: withParam("new", 1), label: "New coupon", icon: Plus }} />
        {tabs}
        <Toolbar
          search={{ name: "q", placeholder: "Find a code", value: query.q }}
          keep={keep}
          filters={[{ name: "state", label: "Status", value: current.state, options: [
            { value: "", label: "Active" }, { value: "scheduled", label: "Scheduled" }, { value: "expired", label: "Expired" },
            { value: "disabled", label: "Disabled" }, { value: "all", label: "All" }] }]}
          total={total}
          noun={["coupon", "coupons"]}
        />
        <DataList<CouponRow>
          rows={rows} rowKey={(c) => c.id} caption="Coupons" titleLabel="Code"
          title={(c) => ({ text: c.code, href: withParam("edit", c.id), meta: discount(c) + (c.minOrder ? ` · min ${formatPrice(c.minOrder)}` : ""),
            extra: <CopyButton compact value={c.code} label={`Copy ${c.code}`} /> })}
          badges={(c) => [STATE_BADGE[couponState(c)]]}
          columns={[
            { key: "dates", label: "Valid", render: (c) => `${c.startsAt ? formatDate(c.startsAt) : "Now"} – ${c.endsAt ? formatDate(c.endsAt) : "no end"}`, onCard: true, hideBelow: "lg" },
            { key: "uses", label: "Uses", render: (c) => `${c.uses}${c.usageLimit ? ` / ${c.usageLimit}` : ""}`, align: "end", onCard: true },
          ]}
          actions={(c) => [
            { label: "Edit", icon: Pencil, href: withParam("edit", c.id) },
            { label: c.active ? "Disable" : "Enable", action: setCouponActive, fields: { id: c.id, active: c.active ? "false" : "true" } },
          ]}
          bulk={{ formId: COUPON_BULK }}
          empty={{ icon: TicketPercent, title: query.q ? "No coupons match" : "No coupons here", action: { href: withParam("new", 1), label: "New coupon" } }}
        />
        <Pager page={query.page} total={total} pageSize={PAGE_SIZE} href={href} />
        <BulkBar formId={COUPON_BULK} action={setCouponsActive} noun={["coupon", "coupons"]}
          actions={[{ value: "enable", label: "Enable" }, { value: "disable", label: "Disable", danger: true }]} />
        {params.new || editing ? (
          <EditPanel title={editing ? editing.code : "New coupon"} closeHref={base}>
            {editing ? <p className="mb-4 text-sm text-text-muted">Used {editing.uses} time{editing.uses === 1 ? "" : "s"} so far.</p> : null}
            <CouponForm key={editing?.id ?? "new"} coupon={editing ?? undefined} action={saveCoupon} />
          </EditPanel>
        ) : null}
      </>
    );
  }

  const pages = await getContentPages();
  return (
    <>
      <PageHeader title="Settings" help="About, Terms, Privacy, Return & Refund, Payment & Shipping and FAQ. A page that is not published shows “page not found” on the shop." />
      {tabs}
      <DataList<ContentPageRow>
        rows={pages} rowKey={(p) => p.slug} caption="Content pages" titleLabel="Page"
        title={(p) => ({ text: p.page?.title ?? p.label, href: `/admin/settings/content/${p.slug}`, meta: `/${p.slug}` })}
        badges={(p) => [!p.page ? { tone: "warning", label: "Not written" } : p.page.published ? { tone: "success", label: "Live" } : { label: "Draft" }]}
        columns={[{ key: "saved", label: "Last saved", render: (p) => (p.page ? <TimeAgo iso={p.page.updatedAt} /> : "–"), onCard: true }]}
        actions={(p) => [{ label: "Edit", icon: Pencil, href: `/admin/settings/content/${p.slug}` }]}
        empty={{ icon: FileText, title: "No content pages" }}
      />
    </>
  );
}
