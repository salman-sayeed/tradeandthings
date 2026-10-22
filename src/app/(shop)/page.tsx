import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { BrandScroll } from "@/features/home/components/BrandScroll";
import { CategoryProductSection } from "@/features/home/components/CategoryProductSection";
import { CategoryStrip } from "@/features/home/components/CategoryStrip";
import { HeroSection } from "@/features/home/components/HeroSection";
import { HomeJsonLd } from "@/features/home/components/HomeJsonLd";
import { NewArrivals } from "@/features/home/components/NewArrivals";
import { SectionBoundary } from "@/features/home/components/SectionBoundary";
import { pageOpenGraph } from "@/lib/seo";

// Home (docs/layouts/LANDING.md). This file only lists sections, in order: one line each.
// ISR: static, refreshed every 300 s and on demand by tag (hero, categories, products, brands).
export const revalidate = 300;

export const metadata: Metadata = {
  title: { absolute: `${siteConfig.name}: lifestyle shopping in Bangladesh` },
  description: siteConfig.description,
  alternates: { canonical: "/" },
  openGraph: pageOpenGraph({ title: siteConfig.name, description: siteConfig.description, url: "/" }),
};

export default function HomePage() {
  return (
    <>
      <h1 className="sr-only">Trade &amp; Things: lifestyle shopping in Bangladesh</h1>
      <HomeJsonLd />
      <SectionBoundary name="hero"><HeroSection /></SectionBoundary>
      <SectionBoundary name="categories"><CategoryStrip /></SectionBoundary>
      <SectionBoundary name="new-arrivals"><NewArrivals /></SectionBoundary>
      <SectionBoundary name="brands"><BrandScroll /></SectionBoundary>
      <SectionBoundary name="men"><CategoryProductSection slug="men" title="Men" /></SectionBoundary>
      <SectionBoundary name="women"><CategoryProductSection slug="women" title="Women" /></SectionBoundary>
    </>
  );
}
