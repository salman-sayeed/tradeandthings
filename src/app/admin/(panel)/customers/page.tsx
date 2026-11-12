import { PhoneCall, Users } from "lucide-react";
import Link from "next/link";
import { buttonClass } from "@/features/admin/components/classes";
import { z } from "zod";
import { CopyButton } from "@/features/admin/components/CopyButton";
import { DataList } from "@/features/admin/components/DataList";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { Pager } from "@/features/admin/components/Pager";
import type { StatusBadgeProps } from "@/features/admin/components/StatusBadge";
import { TimeAgo } from "@/features/admin/components/TimeAgo";
import { Toolbar } from "@/features/admin/components/Toolbar";
import { listCustomers, listPhoneRequests, PAGE_SIZE, type CustomerRow } from "@/features/admin/customers/server/queries";
import { badRate, RISK_RATE } from "@/features/admin/orders/status";
import { requireStaff } from "@/features/admin/server/session";
import { formatPrice } from "@/lib/format-price";

export const metadata = { title: "Customers" };

const querySchema = z.object({
  q: z.string().trim().max(60).catch(""),
  blocked: z.enum(["", "yes", "no"]).catch(""),
  sort: z.enum(["", "spent", "orders"]).catch(""),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Customers from orders, one per phone (docs/ADMIN.md 4.4, ADMIN-UI.md 4): search, Blocked
// filter, sort; a danger badge at 40% cancelled and returned.
export default async function AdminCustomersPage({ searchParams }: Props) {
  await requireStaff();
  const query = querySchema.parse(await searchParams);
  const [{ rows, total }, phoneRequests] = await Promise.all([
    listCustomers(query.page, query.q, {
      sort: query.sort || "last",
      blocked: query.blocked === "" ? undefined : query.blocked === "yes",
    }),
    listPhoneRequests(),
  ]);
  const current = { q: query.q, blocked: query.blocked, sort: query.sort };
  const href = (page: number) => `?${new URLSearchParams(Object.entries({ ...current, page: String(page) }).filter(([, v]) => v))}`;
  const badges = (c: CustomerRow): StatusBadgeProps[] => {
    const rate = badRate(c.orders, c.cancelled, c.returned);
    return [
      ...(c.blocked ? [{ tone: "danger" as const, label: "Blocked" }] : []),
      ...(rate !== null && rate >= RISK_RATE ? [{ tone: "danger" as const, label: `${rate}% cancelled or returned` }]
        : rate ? [{ label: `${rate}% cancelled or returned` }] : []),
    ];
  };

  return (
    <>
      <PageHeader title="Customers" help="One per phone number, built from orders (guest or logged in). Accounts are shown on their orders.">
        <Link href="/admin/customers/phone-requests" className={buttonClass}>
          <PhoneCall size={16} aria-hidden /> Phone change requests{phoneRequests.length ? ` (${phoneRequests.length})` : ""}
        </Link>
      </PageHeader>
      <Toolbar
        search={{ name: "q", placeholder: "Phone or name", value: query.q }}
        filters={[{ name: "blocked", label: "Blocked", value: query.blocked, options: [
          { value: "", label: "Everyone" }, { value: "yes", label: "Blocked" }, { value: "no", label: "Not blocked" }] }]}
        sort={{ name: "sort", label: "Sort", value: query.sort, options: [
          { value: "", label: "Last order" }, { value: "spent", label: "Total spent" }, { value: "orders", label: "Most orders" }] }}
        total={total}
        noun={["customer", "customers"]}
      />
      <DataList<CustomerRow>
        rows={rows}
        rowKey={(c) => c.id}
        caption="Customers"
        titleLabel="Customer"
        title={(c) => ({ text: c.name || c.phone, href: `/admin/customers/${c.id}`, meta: c.phone,
          extra: <CopyButton compact value={c.phone} label={`Copy ${c.phone}`} /> })}
        badges={badges}
        badgesLabel="Risk"
        columns={[
          { key: "orders", label: "Orders", render: (c) => c.orders, align: "end", onCard: true },
          { key: "spent", label: "Spent (delivered)", render: (c) => formatPrice(c.totalSpent), align: "end", onCard: true },
          { key: "last", label: "Last order", render: (c) => (c.lastOrderAt ? <TimeAgo iso={c.lastOrderAt} /> : "–"), hideBelow: "lg" },
        ]}
        empty={{ icon: Users, title: query.q || query.blocked ? "No customers match" : "No customers yet", text: query.q ? "Search by phone digits or part of the name." : "Customers appear with their first order." }}
      />
      <Pager page={query.page} total={total} pageSize={PAGE_SIZE} href={href} />
    </>
  );
}
