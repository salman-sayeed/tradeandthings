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
};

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
