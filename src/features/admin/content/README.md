# admin/content
Implements: docs/ADMIN.md 4.9, LANDING.md 2, 3, 5
Routes: /admin/home
Components: HeroSettingsForm, HeroSlideForm, HomeCardForm, BrandForm (server; images via ImageUploadField, kinds hero-desktop, hero-mobile, card, logo)
Server: queries.ts -> getHomeContent; actions.ts -> saveHeroSettings, saveHeroSlide/deleteHeroSlide, saveHomeCard/deleteHomeCard, saveBrand/deleteBrand
Cache tags: slides and slider settings `hero`; home cards `categories`; brands `brands` and `products`
Gotchas: only uploaded files in our bucket are accepted, so seed rows with placehold.co images must get new images before they can be saved. Replaced and deleted images are removed from Storage.
Gotchas: the shop shows the first 6 shown slides; brands without a logo stay off the home page; a brand used by products cannot be deleted (switch it off).
