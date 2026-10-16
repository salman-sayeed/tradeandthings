/** Category tree for the navbar, mobile drawer and footer (NAVBAR.md section 2). */
export type NavSubcategory = {
  name: string;
  href: string;
  /** "Men" / "Women" inside Footwear */
  groupLabel: string | null;
};

export type NavCategory = {
  name: string;
  slug: string;
  href: string;
  children: NavSubcategory[];
  /** Extra last links in the dropdown, e.g. "Men's Footwear" -> /footwear (NAVBAR.md section 3) */
  extraLinks: { name: string; href: string }[];
};

export type NavLink = { name: string; href: string };
