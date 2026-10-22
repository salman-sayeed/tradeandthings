# admin/content
Implements: docs/ADMIN.md 4.9, LANDING.md 2, 3, 5, CONTENT.md
Routes: /admin/home, /admin/content
Components: HeroSettingsForm, HeroSlideForm, HomeCardForm, BrandForm (server; images via ImageUploadField, kinds hero-desktop, hero-mobile, card, logo)
Components: ContentPageForm (server) title, Markdown text, published; one per page in config/content-pages.ts
Server: page-queries.ts -> getContentPages; page-actions.ts -> saveContentPage (upsert by slug, tag content)
Server: queries.ts -> getHomeContent; actions.ts -> saveHeroSettings, saveHeroSlide/deleteHeroSlide, saveHomeCard/deleteHomeCard, saveBrand/deleteBrand
Cache tags: slides and slider settings (autoplay, interval, navbar text) `hero`; home cards `categories`; brands `brands` and `products`
Gotchas: NAVBAR_TEXT_OPTIONS in schemas.ts copies the shop's list (admin imports no shop feature). Only uploaded files in our bucket are accepted, so seed rows with placehold.co images must get new images before they can be saved. Replaced and deleted images are removed from Storage.
Gotchas: the shop shows the first 6 shown slides; brands without a logo stay off the home page; a brand used by products cannot be deleted (switch it off).
