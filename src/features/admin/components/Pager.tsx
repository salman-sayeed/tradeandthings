import Link from "next/link";

type Props = { page: number; total: number; pageSize: number; href: (page: number) => string };

/** Previous / Page N of M / Next for server-paginated admin lists (ADMIN.md section 1). */
export function Pager({ page, total, pageSize, href }: Props) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <nav className="flex items-center gap-4 text-sm">
      {page > 1 ? <Link href={href(page - 1)}>Previous</Link> : null}
      <span>Page {page} of {pages}</span>
      {page < pages ? <Link href={href(page + 1)}>Next</Link> : null}
    </nav>
  );
}
