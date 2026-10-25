import Link from "next/link";

type SectionHeaderProps = {
  title: string;
  id: string;
  seeAllHref?: string;
};

/** Section title (h2) with an optional "See all" link. */
export function SectionHeader({ title, id, seeAllHref }: SectionHeaderProps) {
  return (
    // <div className="mb-4 flex items-baseline justify-between gap-4">
    <div className="mb-10 flex flex-col items-center gap-1 text-center">
      <h2 id={id} className="text-2xl font-bold md:text-3xl">{title}</h2>
      {seeAllHref ? (
        <Link href={seeAllHref} className="text-sm text-accent-text underline hover:text-primary">See all</Link>
      ) : null}
    </div>
  );
}
