import { Ban, Plus, Trash2 } from "lucide-react";
import { z } from "zod";
import { BlockForm } from "@/features/admin/blocklist/components/BlockForm";
import { blockContact, unblockContact } from "@/features/admin/blocklist/server/actions";
import { listBlocks, PAGE_SIZE, type BlockRow } from "@/features/admin/blocklist/server/queries";
import { CopyButton } from "@/features/admin/components/CopyButton";
import { DataList } from "@/features/admin/components/DataList";
import { EditPanel } from "@/features/admin/components/EditPanel";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { Pager } from "@/features/admin/components/Pager";
import { activeTab, Tabs } from "@/features/admin/components/Tabs";
import { TimeAgo } from "@/features/admin/components/TimeAgo";
import { Toolbar } from "@/features/admin/components/Toolbar";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Blocklist" };

const TABS = ["all", "phone", "ip"] as const;
const querySchema = z.object({
  q: z.string().trim().max(60).catch(""),
  tab: z.unknown().optional().transform((v) => activeTab(v, TABS)),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
  new: z.string().optional().catch(undefined),
});

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Blocked phones and IPs (docs/ADMIN.md 4.5, ADMIN-UI.md 4): tabs by kind, search, add in a side panel.
export default async function AdminBlocklistPage({ searchParams }: Props) {
  await requireStaff();
  const query = querySchema.parse(await searchParams);
  const { rows, total } = await listBlocks(query.page, query.q, query.tab === "all" ? undefined : query.tab);
  const keep: Record<string, string> = query.tab === "all" ? {} : { tab: query.tab };
  const href = (extra: Record<string, string> = {}) => {
    const all: Record<string, string> = { ...keep, q: query.q, ...extra };
    const params = new URLSearchParams(Object.entries(all).filter(([, v]) => v));
    return params.size ? `?${params}` : "/admin/blocklist";
  };

  return (
    <>
      <PageHeader title="Blocklist" help="Blocked phones and IPs cannot place website orders."
        action={{ href: href({ new: "1" }), label: "Block a number or IP", icon: Plus }} />
      <Tabs label="Kind" active={query.tab} hrefFor={(k) => (k === "all" ? "/admin/blocklist" : `?tab=${k}`)}
        tabs={[{ key: "all", label: "All" }, { key: "phone", label: "Phones" }, { key: "ip", label: "IPs" }]} />
      <Toolbar search={{ name: "q", placeholder: "Find a phone or IP", value: query.q }} total={total} noun={["entry", "entries"]} keep={keep} />
      <DataList<BlockRow>
        rows={rows}
        rowKey={(b) => b.id}
        caption="Blocked phones and IPs"
        titleLabel="Phone or IP"
        title={(b) => ({ text: b.value, meta: b.kind === "phone" ? "Phone" : "IP address",
          extra: <CopyButton compact value={b.value} label={`Copy ${b.value}`} /> })}
        columns={[
          { key: "reason", label: "Reason", render: (b) => b.reason, onCard: true },
          { key: "by", label: "Added by", render: (b) => b.addedBy, hideBelow: "lg" },
          { key: "when", label: "When", render: (b) => <TimeAgo iso={b.addedAt} />, onCard: true },
        ]}
        actions={(b) => [{
          label: "Unblock", icon: Trash2, action: unblockContact, fields: { id: b.id },
          confirm: { title: `Unblock ${b.value}?`, body: "They can place website orders again.", confirmLabel: "Unblock", tone: "danger" },
        }]}
        empty={query.q
          ? { icon: Ban, title: "Nothing matches", text: `No blocked phone or IP contains "${query.q}".`, action: { href: href({ q: "" }), label: "Clear search" } }
          : { icon: Ban, title: "Nothing is blocked", text: "Block a phone or IP from an order, a customer, or here." }}
      />
      <Pager page={query.page} total={total} pageSize={PAGE_SIZE} href={(p) => href({ page: String(p) })} />
      {query.new ? (
        <EditPanel title="Block a phone or IP" closeHref={href()}>
          <p className="mb-4 text-sm text-text-muted">The phone or IP can no longer place website orders. Use the number as customers type it; it is stored in the same form checkout compares.</p>
          <BlockForm action={blockContact} afterSave={href()} />
        </EditPanel>
      ) : null}
    </>
  );
}
