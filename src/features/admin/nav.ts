// The admin menu (docs/ADMIN.md section 1, panel layout). Pure data and rules: the sidebar, the
// phone drawer and the unit tests share them. Hiding a group is convenience only; every System
// Admin page still checks access itself with requireStaff("system_admin").

/** Names of the lucide icons, mapped to components in AdminNavLinks (this file stays pure data). */
export type NavIcon =
  | "dashboard" | "orders" | "customers" | "blocklist" | "products" | "stock" | "categories"
  | "home" | "content" | "delivery" | "coupons" | "payments" | "settings" | "staff" | "audit";
export type NavLink = { href: string; label: string; icon: NavIcon; orderBadge?: boolean };
export type NavGroup = { label: string; links: NavLink[] };

const GROUPS: (NavGroup & { systemAdminOnly?: boolean })[] = [
  {
    label: "Sales",
    links: [
      { href: "/admin", label: "Dashboard", icon: "dashboard" },
      { href: "/admin/orders", label: "Orders", orderBadge: true, icon: "orders" },
      { href: "/admin/customers", label: "Customers", icon: "customers" },
      { href: "/admin/blocklist", label: "Blocklist", icon: "blocklist" },
    ],
  },
  {
    label: "Catalog",
    links: [
      { href: "/admin/products", label: "Products", icon: "products" },
      { href: "/admin/stock", label: "Stock", icon: "stock" },
      { href: "/admin/categories", label: "Categories", icon: "categories" },
    ],
  },
  {
    label: "Store",
    links: [
      { href: "/admin/home", label: "Home content", icon: "home" },
      { href: "/admin/content", label: "Content pages", icon: "content" },
      { href: "/admin/delivery", label: "Delivery", icon: "delivery" },
      { href: "/admin/coupons", label: "Coupons", icon: "coupons" },
      { href: "/admin/payments", label: "Payments", icon: "payments" },
      { href: "/admin/settings", label: "Settings", icon: "settings" },
    ],
  },
  {
    label: "System Admin",
    systemAdminOnly: true,
    links: [
      { href: "/admin/users", label: "Staff", icon: "staff" },
      { href: "/admin/audit", label: "Audit log", icon: "audit" },
    ],
  },
];

/** The groups this person sees: the System Admin group only for System Admins. */
export function navGroupsFor(roles: string[]): NavGroup[] {
  const isSystemAdmin = roles.includes("system_admin");
  return GROUPS.filter((g) => !g.systemAdminOnly || isSystemAdmin).map(({ label, links }) => ({ label, links }));
}

/** The link to highlight: an exact match, or a page under it (the dashboard only matches itself). */
export function isCurrentLink(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** The group and page label for the top bar ("Catalog", "Products"): the link this page sits under. */
export function sectionFor(pathname: string): { group: string; label: string } | null {
  for (const group of GROUPS) {
    const link = group.links.find((l) => isCurrentLink(pathname, l.href));
    if (link) return { group: group.label, label: link.label };
  }
  if (pathname === "/admin/password") return { group: "Account", label: "Change password" };
  return null;
}
