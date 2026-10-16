import { BRAND_MARQUEE_MIN } from "../constants";
import { getBrands } from "../server/getBrands";
import type { Brand } from "../types";
import { SectionHeader } from "./SectionHeader";

/**
 * Brand logos, display only. From 5 logos the row scrolls by CSS (pauses on hover, stops with
 * reduced motion and can then be swiped); fewer are shown static and centered. No JavaScript.
 */
export async function BrandScroll() {
  const brands = await getBrands();
  if (brands.length === 0) return null;
  const animate = brands.length >= BRAND_MARQUEE_MIN;
  return (
    <section aria-labelledby="home-brands" className="mt-[var(--section-gap)]">
      <div className="container-page">
        <SectionHeader id="home-brands" title="Our Brands" />
      </div>
      {animate ? (
        <div className="no-scrollbar overflow-x-auto">
          <div className="marquee flex w-max">
            <BrandList brands={brands} />
            <BrandList brands={brands} duplicate />
          </div>
        </div>
      ) : (
        <div className="container-page">
          <BrandList brands={brands} centered />
        </div>
      )}
    </section>
  );
}

function BrandList({ brands, duplicate, centered }: { brands: Brand[]; duplicate?: boolean; centered?: boolean }) {
  return (
    <ul aria-hidden={duplicate} className={`flex shrink-0 items-center gap-10 px-5 ${centered ? "flex-wrap justify-center" : ""}`}>
      {brands.map((brand) => (
        <li key={brand.id}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={brand.logoSrc} alt={duplicate ? "" : brand.name} width={150} height={60} loading="lazy" decoding="async" className="h-12 w-auto object-contain" />
        </li>
      ))}
    </ul>
  );
}
