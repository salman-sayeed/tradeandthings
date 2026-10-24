# admin/content
Implements: docs/ADMIN.md 4.9, LANDING.md 2, 3, 5, CONTENT.md
Routes: /admin/home (?tab=settings|cards|brands, ?edit=<id> / ?new=1 side panel), Settings tab /admin/settings?tab=content, edit at /admin/settings/content/[slug]; /admin/content redirects
Components: HeroSettingsForm (Save bar), HeroSlideForm, HomeCardForm, BrandForm (server, side-panel forms that close after saving; card and logo via ImageUploadField); lists are DataList with up/down in page.tsx
Components: HeroImageField (client) one hero image: uncropped upload at two widths (products/image.ts prepareHeroImage, rules in products/hero-rules.ts), size warning, FocalPointPicker (client: drag the dot or type X/Y) and HeroCropPreview (laptop 16:10, wide 21:9, tablet 4:3, phone 9:19.5; same object-position as the shop, lib/focal-point.ts)
Components: ContentPageForm (server) title, Markdown text, published, formatting help, Save bar; one page per edit route (config/content-pages.ts)
Server: page-queries.ts -> getContentPages; page-actions.ts -> saveContentPage (upsert by slug, tag content)
Server: queries.ts -> getHomeContent (brands with product counts); actions.ts -> moveHeroSlide/moveHomeCard/moveBrand (reorder.ts), saveHeroSettings, saveHeroSlide/deleteHeroSlide, saveHomeCard/deleteHomeCard, saveBrand/deleteBrand
Cache tags: slides and slider settings (autoplay, interval, navbar text) `hero`; home cards `categories`; brands `brands` and `products`
Gotchas: NAVBAR_TEXT_OPTIONS in schemas.ts copies the shop's list (admin imports no shop feature). Only uploaded files in our bucket are accepted, so seed rows with placehold.co images must get new images before they can be saved. Replaced and deleted images are removed from Storage.
Gotchas: the shop shows the first 6 shown slides; brands without a logo stay off the home page; a brand used by products cannot be deleted (switch it off).
