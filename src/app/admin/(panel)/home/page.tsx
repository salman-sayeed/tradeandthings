import { Images, LayoutGrid, Pencil, Plus, Tag, Trash2 } from "lucide-react";
import { DataList } from "@/features/admin/components/DataList";
import { EditPanel } from "@/features/admin/components/EditPanel";
import { PageHeader } from "@/features/admin/components/PageHeader";
import type { StatusBadgeProps } from "@/features/admin/components/StatusBadge";
import { activeTab, Tabs } from "@/features/admin/components/Tabs";
import { BrandForm } from "@/features/admin/content/components/BrandForm";
import { HeroSettingsForm } from "@/features/admin/content/components/HeroSettingsForm";
import { HeroSlideForm } from "@/features/admin/content/components/HeroSlideForm";
import { HomeCardForm } from "@/features/admin/content/components/HomeCardForm";
import {
  deleteBrand, deleteHeroSlide, deleteHomeCard, moveBrand, moveHeroSlide, moveHomeCard, saveBrand, saveHeroSettings, saveHeroSlide, saveHomeCard,
} from "@/features/admin/content/server/actions";
import { getHomeContent, type BrandRow, type HeroSlideRow, type HomeCardRow } from "@/features/admin/content/server/queries";
import { createImageUpload } from "@/features/admin/products/server/actions";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Home content" };

const TABS = ["slides", "settings", "cards", "brands"] as const;
const SHOWN_SLIDES = 6;
const next = (rows: { sortOrder: number }[]) => (rows.at(-1)?.sortOrder ?? 0) + 10;
const shown = (active: boolean): StatusBadgeProps => (active ? { tone: "success", label: "Shown" } : { label: "Hidden" });

type Props = { searchParams: Promise<{ tab?: string; edit?: string; new?: string }> };

// Hero slides, slider settings, home category cards and brand logos (docs/ADMIN.md 4.9,
// ADMIN-UI.md 4): one tab each, lists with up/down, one item at a time in a side panel. Saves
// show on the shop's home page right away (cache tags hero, categories, brands).
export default async function AdminHomeContentPage({ searchParams }: Props) {
  await requireStaff();
  const params = await searchParams;
  const tab = activeTab(params.tab, TABS);
  const content = await getHomeContent();
  const base = tab === "slides" ? "/admin/home" : `/admin/home?tab=${tab}`;
  const withParam = (key: string, value: string | number) => `${base}${base.includes("?") ? "&" : "?"}${key}=${value}`;
  const editId = Number(params.edit) || null;
  const visibleSlides = content.slides.filter((s) => s.active).slice(0, SHOWN_SLIDES).map((s) => s.id);

  const deleteAction = (label: string, action: typeof deleteHeroSlide, id: number, name: string) => ({
    label, icon: Trash2, danger: true, action, fields: { id },
    confirm: { title: `Delete ${name}?`, confirmLabel: "Delete", tone: "danger" as const },
  });

  const header = {
    slides: { help: `The home page shows the first ${SHOWN_SLIDES} shown slides in this order. Desktop 1920 x 1080 px (landscape), mobile 1080 x 1920 px (portrait); not cropped, set a focal point.`, action: "New slide" },
    settings: { help: "How the slider moves, and the navbar text colour over it.", action: null },
    cards: { help: "Shop by Category: desktop shows 12 cards, phones the first 6. Image 600 x 600 px.", action: "New card" },
    brands: { help: "Brands with a logo show in the home page brand row; brands are also chosen on the product form.", action: "New brand" },
  }[tab];

  return (
    <>
      <PageHeader title="Home content" help={header.help}
        action={header.action ? { href: withParam("new", 1), label: header.action, icon: Plus } : undefined} />
      <Tabs label="Home sections" active={tab} hrefFor={(k) => (k === "slides" ? "/admin/home" : `/admin/home?tab=${k}`)}
        tabs={[
          { key: "slides", label: "Hero slides", count: content.slides.length },
          { key: "settings", label: "Hero settings" },
          { key: "cards", label: "Category cards", count: content.cards.length },
          { key: "brands", label: "Brands", count: content.brands.length },
        ]} />

      {tab === "slides" ? (
        <DataList<HeroSlideRow>
          rows={content.slides} rowKey={(s) => s.id} caption="Hero slides" titleLabel="Slide"
          title={(s) => ({ text: s.alt, href: withParam("edit", s.id), meta: s.linkUrl ?? "No link" })}
          thumbnail={(s) => ({ src: s.mobileImageUrl })}
          badges={(s) => [shown(s.active), ...(s.active && !visibleSlides.includes(s.id) ? [{ label: `Not shown (over ${SHOWN_SLIDES})` }] : [])]}
          actions={(s) => [{ label: "Edit", icon: Pencil, href: withParam("edit", s.id) }, deleteAction("Delete slide", deleteHeroSlide, s.id, "this slide")]}
          reorder={{ move: moveHeroSlide }}
          empty={{ icon: Images, title: "No slides yet", text: "Without slides the home page starts with the categories.", action: { href: withParam("new", 1), label: "New slide" } }}
        />
      ) : tab === "settings" ? (
        <HeroSettingsForm autoplay={content.heroAutoplay} intervalSeconds={content.heroIntervalSeconds} navbarText={content.heroNavbarText} action={saveHeroSettings} />
      ) : tab === "cards" ? (
        <DataList<HomeCardRow>
          rows={content.cards} rowKey={(c) => c.id} caption="Home category cards" titleLabel="Card"
          title={(c) => ({ text: c.label, href: withParam("edit", c.id), meta: content.categories.find((x) => x.id === c.categoryId)?.label })}
          thumbnail={(c) => ({ src: c.imageUrl })}
          badges={(c) => [shown(c.active)]}
          actions={(c) => [{ label: "Edit", icon: Pencil, href: withParam("edit", c.id) }, deleteAction("Delete card", deleteHomeCard, c.id, c.label)]}
          reorder={{ move: moveHomeCard }}
          empty={{ icon: LayoutGrid, title: "No category cards yet", action: { href: withParam("new", 1), label: "New card" } }}
        />
      ) : (
        <DataList<BrandRow>
          rows={content.brands} rowKey={(b) => b.id} caption="Brands" titleLabel="Brand"
          title={(b) => ({ text: b.name, href: withParam("edit", b.id), meta: `Used by ${b.products} product${b.products === 1 ? "" : "s"}${b.logoUrl ? "" : " · no logo, not on the home page"}` })}
          thumbnail={(b) => ({ src: b.logoUrl })}
          badges={(b) => [b.active ? { tone: "success", label: "Active" } : { label: "Off" }]}
          actions={(b) => [
            { label: "Edit", icon: Pencil, href: withParam("edit", b.id) },
            ...(b.products ? [] : [deleteAction("Delete brand", deleteBrand, b.id, b.name)]),
          ]}
          reorder={{ move: moveBrand }}
          empty={{ icon: Tag, title: "No brands yet", action: { href: withParam("new", 1), label: "New brand" } }}
        />
      )}

      {tab === "slides" && (params.new || editId) ? (
        <EditPanel title={editId ? "Edit slide" : "New slide"} closeHref={base}>
          <HeroSlideForm key={editId ?? "new"} slide={content.slides.find((s) => s.id === editId)} save={saveHeroSlide}
            createUpload={createImageUpload} nextSortOrder={next(content.slides)} afterSave={base} />
        </EditPanel>
      ) : null}
      {tab === "cards" && (params.new || editId) ? (
        <EditPanel title={editId ? "Edit card" : "New card"} closeHref={base}>
          <HomeCardForm key={editId ?? "new"} card={content.cards.find((c) => c.id === editId)} categories={content.categories} save={saveHomeCard}
            createUpload={createImageUpload} nextSortOrder={next(content.cards)} afterSave={base} />
        </EditPanel>
      ) : null}
      {tab === "brands" && (params.new || editId) ? (
        <EditPanel title={editId ? "Edit brand" : "New brand"} closeHref={base}>
          <BrandForm key={editId ?? "new"} brand={content.brands.find((b) => b.id === editId)} save={saveBrand}
            createUpload={createImageUpload} nextSortOrder={next(content.brands)} afterSave={base} />
        </EditPanel>
      ) : null}
    </>
  );
}
