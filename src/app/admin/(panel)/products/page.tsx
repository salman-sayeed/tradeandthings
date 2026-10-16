import Link from "next/link";
import { ProductFilters } from "@/features/admin/products/components/ProductFilters";
import { ProductList } from "@/features/admin/products/components/ProductList";
import { listQuerySchema } from "@/features/admin/products/schemas";
import { getFormOptions, listProducts, PAGE_SIZE } from "@/features/admin/products/server/queries";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Products" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AdminProductsPage({ searchParams }: Props) {
  await requireStaff();
  const query = listQuerySchema.parse(await searchParams);
  const [{ rows, total }, options] = await Promise.all([listProducts(query), getFormOptions()]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageHref = (page: number) =>
    `?${new URLSearchParams({ q: query.q, status: query.status, page: String(page), ...(query.category ? { category: String(query.category) } : {}) })}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Products</h1>
        <Link href="/admin/products/new" className="rounded-sm bg-accent px-4 py-2 font-semibold text-on-accent">New product</Link>
      </div>
      <ProductFilters query={query} categories={options.categories} />
      <p className="text-sm text-text-muted">{total} product(s)</p>
      <ProductList rows={rows} />
      {pages > 1 ? (
        <nav className="flex items-center gap-4 text-sm">
          {query.page > 1 ? <Link href={pageHref(query.page - 1)}>Previous</Link> : null}
          <span>Page {query.page} of {pages}</span>
          {query.page < pages ? <Link href={pageHref(query.page + 1)}>Next</Link> : null}
        </nav>
      ) : null}
    </div>
  );
}
