import { Boxes, ExternalLink, Package, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { BulkBar } from "@/features/admin/components/BulkBar";
import { DataList } from "@/features/admin/components/DataList";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { Pager } from "@/features/admin/components/Pager";
import type { RowAction } from "@/features/admin/components/RowActionButton";
import type { StatusBadgeProps } from "@/features/admin/components/StatusBadge";
import { Toolbar } from "@/features/admin/components/Toolbar";
import { listQuerySchema } from "@/features/admin/products/schemas";
import { setProductsRemoved } from "@/features/admin/products/server/actions";
import { getFormOptions, listProducts, PAGE_SIZE, type ProductRow } from "@/features/admin/products/server/queries";
import { requireStaff } from "@/features/admin/server/session";
import { publicEnv } from "@/lib/env";
import { formatPrice } from "@/lib/format-price";

export const metadata = { title: "Products" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const BULK_FORM = "products-bulk";

// Products (docs/ADMIN.md 4.6, ADMIN-UI.md 4): search, filters, sort, bulk Remove and Restore.
export default async function AdminProductsPage({ searchParams }: Props) {
  await requireStaff();
  const query = listQuerySchema.parse(await searchParams);
  const [{ rows, total }, options] = await Promise.all([listProducts(query), getFormOptions()]);

  const current: Record<string, string> = {
    q: query.q, category: query.category ? String(query.category) : "",
    status: query.status === "active" ? "" : query.status, stock: query.stock, sort: query.sort === "newest" ? "" : query.sort,
  };
  const pageHref = (page: number) => `?${new URLSearchParams(Object.entries({ ...current, page: String(page) }).filter(([, v]) => v))}`;
  const tops = options.categories.filter((c) => c.parentId === null);
  const categoryOptions = [
    { value: "", label: "All categories" },
    ...tops.flatMap((top) => [
      { value: String(top.id), label: `All ${top.name}`, group: top.name },
      ...options.categories.filter((c) => c.parentId === top.id).map((c) => ({ value: String(c.id), label: c.name, group: top.name })),
    ]),
  ];
  const remove = (p: ProductRow, op: "remove" | "restore"): RowAction => op === "remove"
    ? { label: "Remove from shop", icon: Trash2, danger: true, action: setProductsRemoved, fields: { ids: p.id, op },
        confirm: { title: `Remove ${p.name}?`, body: "It leaves the shop but stays in the database and in past orders. You can restore it.", confirmLabel: "Remove", tone: "danger" } }
    : { label: "Restore to shop", icon: RotateCcw, action: setProductsRemoved, fields: { ids: p.id, op } };
  const badges = (p: ProductRow): StatusBadgeProps[] => [
    p.removed ? { label: "Removed" } : { tone: "success", label: "Live" },
    p.upcoming ? { tone: "warning", label: "Upcoming" }
      : !p.inStock ? { tone: "danger", label: "Out of stock" } : p.lowSizes ? { tone: "warning", label: `Low: ${p.lowSizes} size${p.lowSizes === 1 ? "" : "s"}` } : { tone: "success", label: "In stock" },
  ];

  return (
    <>
      <PageHeader title="Products" help="Everything the shop sells. Open a product to edit it; tick rows to remove or restore several at once."
        action={{ href: "/admin/products/new", label: "New product", icon: Plus }} />
      <Toolbar
        search={{ name: "q", placeholder: "Search name, product code or SKU", value: query.q }}
        filters={[
          { name: "category", label: "Category", value: current.category!, options: categoryOptions },
          { name: "status", label: "Status", value: current.status!, options: [
            { value: "", label: "Live" }, { value: "removed", label: "Removed" }, { value: "all", label: "Live and removed" }] },
          { name: "stock", label: "Stock", value: query.stock, options: [
            { value: "", label: "Any stock" }, { value: "out", label: "Out of stock" }, { value: "low", label: "Low stock" }, { value: "upcoming", label: "Upcoming" }] },
        ]}
        sort={{ name: "sort", label: "Sort", value: current.sort!, options: [
          { value: "", label: "Newest first" }, { value: "name", label: "Name A–Z" }, { value: "price", label: "Price, low to high" }, { value: "price-desc", label: "Price, high to low" }] }}
        total={total}
        noun={["product", "products"]}
      />
      <DataList<ProductRow>
        rows={rows}
        rowKey={(p) => p.id}
        caption="Products"
        title={(p) => ({ text: p.name, href: `/admin/products/${p.id}`, meta: `${p.productCode} · ${p.sizes.join(", ")}` })}
        thumbnail={(p) => ({ src: p.thumbUrl })}
        badges={badges}
        columns={[
          { key: "category", label: "Category", render: (p) => p.categoryName, hideBelow: "lg" },
          { key: "price", label: "Price", render: (p) => formatPrice(p.price), align: "end", onCard: true },
        ]}
        actions={(p) => [
          { label: "Edit", icon: Pencil, href: `/admin/products/${p.id}` },
          { label: "Change stock", icon: Boxes, href: `/admin/stock?q=${encodeURIComponent(p.productCode)}` },
          ...(p.removed ? [] : [{ label: "View in shop", icon: ExternalLink, href: new URL(`/product/${p.slug}`, publicEnv.NEXT_PUBLIC_SITE_URL).toString() }]),
          remove(p, p.removed ? "restore" : "remove"),
        ]}
        bulk={{ formId: BULK_FORM }}
        empty={query.q || query.category || query.stock
          ? { icon: Package, title: "No products match", text: "Try another search or clear the filters.", action: { href: "/admin/products", label: "Clear filters" } }
          : { icon: Package, title: "No products yet", text: "Add the first product to start selling.", action: { href: "/admin/products/new", label: "New product" } }}
      />
      <Pager page={query.page} total={total} pageSize={PAGE_SIZE} href={pageHref} />
      <BulkBar formId={BULK_FORM} action={setProductsRemoved} noun={["product", "products"]} actions={[
        { value: "remove", label: "Remove", danger: true,
          confirm: { title: "Remove the selected products?", body: "They leave the shop but stay in the database and in past orders. You can restore them.", confirmLabel: "Remove", tone: "danger" } },
        { value: "restore", label: "Restore" },
      ]} />
    </>
  );
}
