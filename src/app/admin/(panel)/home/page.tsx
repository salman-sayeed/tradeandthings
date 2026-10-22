import { PageHeader } from "@/features/admin/components/PageHeader";
import { BrandForm } from "@/features/admin/content/components/BrandForm";
import { HeroSettingsForm } from "@/features/admin/content/components/HeroSettingsForm";
import { HeroSlideForm } from "@/features/admin/content/components/HeroSlideForm";
import { HomeCardForm } from "@/features/admin/content/components/HomeCardForm";
import {
  deleteBrand, deleteHeroSlide, deleteHomeCard, saveBrand, saveHeroSettings, saveHeroSlide, saveHomeCard,
} from "@/features/admin/content/server/actions";
import { getHomeContent } from "@/features/admin/content/server/queries";
import { createImageUpload } from "@/features/admin/products/server/actions";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Home content" };

const next = (rows: { sortOrder: number }[]) => (rows.at(-1)?.sortOrder ?? 0) + 10;

// Hero slides, home category cards and brand logos (docs/ADMIN.md 4.9). Saves show on the
// shop's home page right away (cache tags hero, categories, brands).
export default async function AdminHomeContentPage() {
  await requireStaff();
  const content = await getHomeContent();
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Home content" />

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Hero slides</h2>
        <p className="text-sm text-text-muted">The home page shows the first 6 shown slides in sort order. Desktop 1920 x 900 px, mobile 900 x 1125 px.</p>
        <HeroSettingsForm autoplay={content.heroAutoplay} intervalSeconds={content.heroIntervalSeconds} navbarText={content.heroNavbarText} action={saveHeroSettings} />
        {content.slides.map((s) => (
          <HeroSlideForm key={s.id} slide={s} save={saveHeroSlide} remove={deleteHeroSlide} createUpload={createImageUpload} />
        ))}
        <h3 className="font-semibold">New slide</h3>
        <HeroSlideForm save={saveHeroSlide} remove={deleteHeroSlide} createUpload={createImageUpload} nextSortOrder={next(content.slides)} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Home category cards</h2>
        <p className="text-sm text-text-muted">Desktop shows 12 cards, phones the first 6. Image 600 x 600 px.</p>
        {content.cards.map((c) => (
          <HomeCardForm key={c.id} card={c} categories={content.categories} save={saveHomeCard} remove={deleteHomeCard} createUpload={createImageUpload} />
        ))}
        <h3 className="font-semibold">New card</h3>
        <HomeCardForm categories={content.categories} save={saveHomeCard} remove={deleteHomeCard} createUpload={createImageUpload} nextSortOrder={next(content.cards)} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Brands</h2>
        <p className="text-sm text-text-muted">Brands with a logo show in the home page brand row. Brands are also chosen on the product form.</p>
        {content.brands.map((b) => (
          <BrandForm key={b.id} brand={b} save={saveBrand} remove={deleteBrand} createUpload={createImageUpload} />
        ))}
        <h3 className="font-semibold">New brand</h3>
        <BrandForm save={saveBrand} remove={deleteBrand} createUpload={createImageUpload} nextSortOrder={next(content.brands)} />
      </section>
    </div>
  );
}
