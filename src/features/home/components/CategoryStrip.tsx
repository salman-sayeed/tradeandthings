import Link from "next/link";
import { getHomeCategories } from "../server/getHomeCategories";
import { CategoryStripScroller } from "./CategoryStripScroller";
import { SectionHeader } from "./SectionHeader";

/** "Shop by Category": 1:1 image cards, about 2.5 visible on mobile, 4 from md, 5 from lg, 6 from xl. */
export async function CategoryStrip() {
  const cards = await getHomeCategories();
  if (cards.length === 0) return null;
  return (
    <section aria-labelledby="home-categories" className="container-page mt-[var(--section-gap)]">
      <SectionHeader id="home-categories" title="Shop by Category" />
      <CategoryStripScroller>
        <ul className="flex gap-[var(--grid-gap)]">
          {cards.map((card) => (
            <li key={card.id} className="w-[40%] shrink-0 snap-start md:w-[calc((100%-3*var(--grid-gap))/4)] lg:w-[calc((100%-4*var(--grid-gap))/5)] xl:w-[calc((100%-5*var(--grid-gap))/6)]">
              <Link href={card.href} className="block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={card.imageSrc}
                  alt=""
                  width={600}
                  height={600}
                  loading="lazy"
                  decoding="async"
                  className="aspect-square w-full rounded-md bg-bg-subtle object-cover"
                />
                <span className="mt-2 block text-center text-sm font-medium">{card.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </CategoryStripScroller>
    </section>
  );
}
