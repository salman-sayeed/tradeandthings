export type HeroSlide = {
  id: string;
  desktopSrc: string;
  mobileSrc: string;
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
