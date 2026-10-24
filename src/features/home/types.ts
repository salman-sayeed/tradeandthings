export type HeroSlide = {
  id: string;
  /** Largest file; also the fallback for slides uploaded before srcset (no small width) */
  desktopSrc: string;
  mobileSrc: string;
  /** "small 1280w, large 1920w", or null on old slides */
  desktopSrcSet: string | null;
  mobileSrcSet: string | null;
  /** CSS object-position from the admin's focal point, e.g. "50% 30%" */
  desktopPosition: string;
  mobilePosition: string;
  alt: string;
  href: string | null;
};

export type HeroData = {
  slides: HeroSlide[];
  autoplay: boolean;
  intervalSeconds: number;
  /** Colour of the navbar text while it sits transparent over the hero */
  navbarText: NavbarText;
};

export type NavbarText = "dark" | "light";

export type HomeCategoryCard = {
  id: string;
  label: string;
  imageSrc: string;
  href: string;
};

export type Brand = {
  id: string;
  name: string;
  logoSrc: string;
};
