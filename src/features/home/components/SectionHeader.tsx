import Link from "next/link";

type SectionHeaderProps = {
  title: string;
  id: string;
  seeAllHref?: string;
};

/** Section title (h2) with an optional "See all" link. */
export function SectionHeader({ title, id, seeAllHref }: SectionHeaderProps) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <h2 id={id} className="text-xl font-semibold md:text-2xl">{title}</h2>
      {seeAllHref ? (
        <Link href={seeAllHref} className="text-sm text-accent-text underline hover:text-primary">See all</Link>
      ) : null}
    </div>
  );
}
