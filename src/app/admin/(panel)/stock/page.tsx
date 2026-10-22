import { Boxes, History, Plus, SlidersVertical, Truck } from "lucide-react";
import Link from "next/link";
import { CopyButton } from "@/features/admin/components/CopyButton";
import { DataList } from "@/features/admin/components/DataList";
import { EditPanel } from "@/features/admin/components/EditPanel";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { Pager } from "@/features/admin/components/Pager";
import { Tabs } from "@/features/admin/components/Tabs";
import { Toolbar } from "@/features/admin/components/Toolbar";
import { requireStaff } from "@/features/admin/server/session";
import { AdjustForm } from "@/features/admin/stock/components/AdjustForm";
import { ConsignmentForm } from "@/features/admin/stock/components/ConsignmentForm";
import { MovementList } from "@/features/admin/stock/components/MovementList";
import { stockQuerySchema } from "@/features/admin/stock/schemas";
import { adjustStock, createConsignment } from "@/features/admin/stock/server/actions";
import {
  countLowStock, getStockOptions, getVariantStock, listConsignments, listLowStock, lowStockThreshold, PAGE_SIZE, searchVariants,
  type ConsignmentRow, type VariantRow,
} from "@/features/admin/stock/server/queries";
import { formatDate, todayInDhaka } from "@/lib/format-date";

export const metadata = { title: "Stock" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Stock (docs/ADMIN.md 4.7, ADMIN-UI.md 4): tabs All sizes, Low stock, Consignments; Adjust in a
// side panel (?adjust=<variant>), a new consignment in one too (?tab=consignments&new=1).
export default async function AdminStockPage({ searchParams }: Props) {
  await requireStaff();
  const query = stockQuerySchema.parse(await searchParams);
  const keep: Record<string, string> = query.tab === "all" ? {} : { tab: query.tab };
  const href = (extra: Record<string, string> = {}) => {
    const params = new URLSearchParams(Object.entries({ ...keep, q: query.q, ...extra }).filter(([, v]) => v));
    return params.size ? `/admin/stock?${params}` : "/admin/stock";
  };

  const [lowCount, threshold, adjusting] = await Promise.all([
    countLowStock(),
    lowStockThreshold(),
    query.adjust ? Promise.all([getVariantStock(query.adjust), getStockOptions()]) : null,
  ]);

  const tabs = (
    <Tabs label="Stock views" active={query.tab} hrefFor={(k) => (k === "all" ? "/admin/stock" : `/admin/stock?tab=${k}`)}
      tabs={[{ key: "all", label: "All sizes" }, { key: "low", label: "Low stock", count: lowCount }, { key: "consignments", label: "Consignments" }]} />
  );

  if (query.tab === "consignments") {
    const [{ rows, total }, options] = await Promise.all([listConsignments(query.page), getStockOptions()]);
    return (
      <>
        <PageHeader title="Stock" help="Every shipment that brought stock in. Pick one when you add stock." action={{ href: href({ new: "1" }), label: "New consignment", icon: Plus }} />
        {tabs}
        <DataList<ConsignmentRow>
          rows={rows}
          rowKey={(c) => c.id}
          caption="Consignments"
          titleLabel="Consignment"
          title={(c) => ({ text: c.number, meta: c.note ?? undefined })}
          columns={[
            { key: "date", label: "Received", render: (c) => formatDate(c.receivedOn), onCard: true },
            { key: "origin", label: "Origin", render: (c) => c.origin ?? "–", onCard: true },
            { key: "units", label: "Units in", render: (c) => c.unitsIn, align: "end", onCard: true },
          ]}
          empty={{ icon: Truck, title: "No consignments yet", text: "Add one when a shipment arrives, or while adding stock." }}
        />
        <Pager page={query.page} total={total} pageSize={PAGE_SIZE} href={(p) => href({ page: String(p) })} />
        {query.new ? (
          <EditPanel title="New consignment" closeHref={href()}>
            <ConsignmentForm origins={options.origins} today={todayInDhaka()} action={createConsignment} afterSave={href()} />
          </EditPanel>
        ) : null}
      </>
    );
  }

  const low = query.tab === "low";
  const { rows, total } = low ? await listLowStock(query.page) : await searchVariants(query);
  const [variant, options] = adjusting ?? [null, null];

  return (
    <>
      <PageHeader title="Stock" help={low
        ? `Sizes still on sale with ${threshold} or fewer left (the low-stock setting), emptiest first.`
        : "Every stock change goes through Adjust and is logged with a reason."} />
      {tabs}
      {low ? null : <Toolbar search={{ name: "q", placeholder: "Search SKU or product name", value: query.q }} total={total} noun={["size", "sizes"]} />}
      <DataList<VariantRow>
        rows={rows}
        rowKey={(v) => v.id}
        caption={low ? "Low stock sizes" : "Sizes"}
        titleLabel="Product and size"
        title={(v) => ({ text: `${v.productName} · ${v.sizeLabel}`, href: `/admin/stock/${v.id}`, meta: v.sku,
          extra: <CopyButton compact value={v.sku} label={`Copy ${v.sku}`} /> })}
        thumbnail={(v) => ({ src: v.thumbUrl })}
        badgesLabel="Stock"
        badges={(v) => [
          v.stock === 0 ? { tone: "danger", label: "0 in stock" } : v.stock <= threshold ? { tone: "warning", label: `${v.stock} left` } : { tone: "success", label: `${v.stock} in stock` },
          ...(v.active ? [] : [{ label: "Size off" }]),
        ]}
        actions={(v) => [
          { label: "Adjust", icon: SlidersVertical, href: href({ adjust: String(v.id), page: query.page > 1 ? String(query.page) : "" }) },
          { label: "Full history", icon: History, href: `/admin/stock/${v.id}` },
        ]}
        empty={low
          ? { icon: Boxes, title: "Nothing is low on stock", text: `No size on sale has ${threshold} or fewer left.` }
          : { icon: Boxes, title: query.q ? "No sizes match" : "No sizes yet", text: query.q ? "Try a SKU, a product code or part of a name." : "Sizes appear when products are created." }}
      />
      <Pager page={query.page} total={total} pageSize={PAGE_SIZE} href={(p) => href({ page: String(p) })} />
      {variant && options ? (
        <EditPanel title={`Adjust ${variant.productName} · ${variant.sizeLabel}`} closeHref={href({ page: query.page > 1 ? String(query.page) : "" })}>
          <div className="flex flex-col gap-5 pb-6">
            <p className="flex flex-wrap items-baseline gap-x-3 text-sm">
              <span className="text-3xl font-semibold tabular-nums">{variant.stock}</span> in stock
              <span className="font-mono text-xs text-text-muted">{variant.sku}</span>
            </p>
            <AdjustForm variantId={variant.id} options={options} today={todayInDhaka()} action={adjustStock} />
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Recent movements</h3>
              <Link href={`/admin/stock/${variant.id}`} className="text-sm text-accent-text underline">Full history</Link>
            </div>
            <MovementList movements={variant.movements.slice(0, 10)} compact />
          </div>
        </EditPanel>
      ) : null}
    </>
  );
}
