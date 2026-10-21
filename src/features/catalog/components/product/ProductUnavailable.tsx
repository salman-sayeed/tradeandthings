import Link from "next/link";
import { getNavCategories } from "@/features/layout/server/getNavCategories";

/**
 * "This product is no longer available", with Home and the categories. A removed product is
 * hidden from shoppers by the database, so its former category cannot be looked up here:
 * every top-level category is offered instead.
 */
export async function ProductUnavailable() {
  const categories = await getNavCategories();
  return (
    <div className="container-page flex flex-col items-start gap-4 py-[var(--section-gap)]">
      <h1 className="text-2xl font-semibold md:text-3xl">This product is no longer available</h1>
      <p className="text-text-muted">It may have sold out for good or been removed from the shop.</p>
      <Link href="/" className="min-h-11 rounded-md bg-accent px-5 py-3 text-sm font-semibold text-on-accent hover:bg-primary">
        Go to the home page
      </Link>
      {categories.length ? (
        <nav aria-label="Categories">
          <ul className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={c.href} className="flex min-h-11 items-center rounded-full border border-border px-4 text-sm hover:border-text">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
