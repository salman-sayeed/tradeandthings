/** Home page counts and hero defaults (LANDING.md). Change a number here to show more rows. */
export const NEW_ARRIVAL_COUNT = 8;
export const CATEGORY_SECTION_COUNT = 12;
/** Men and Women sections show only this many below 768 px */
export const CATEGORY_SECTION_MOBILE_COUNT = 6;
/** Brand row animates only from this many logos; fewer are shown static and centered */
export const BRAND_MARQUEE_MIN = 5;

export const HERO_DEFAULTS = { autoplay: true, intervalSeconds: 5, navbarText: "dark" } as const;
export const NAVBAR_TEXT_OPTIONS = ["dark", "light"] as const;
export const HERO_INTERVAL_RANGE = { min: 3, max: 10 } as const;
