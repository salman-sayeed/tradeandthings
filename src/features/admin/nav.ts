// The admin menu (docs/ADMIN.md section 1, panel layout). Pure data and rules: the sidebar, the
// phone drawer and the unit tests share them. Hiding a group is convenience only; every System
// Admin page still checks access itself with requireStaff("system_admin").

export type NavLink = { href: string; label: string; orderBadge?: boolean };
export type NavGroup = { label: string; links: NavLink[] };

const GROUPS: (NavGroup & { systemAdminOnly?: boolean })[] = [
  {
    label: "Sales",
    links: [
      { href: "/admin", label: "Dashboard" },
      { href: "/admin/orders", label: "Orders", orderBadge: true },
      { href: "/admin/customers", label: "Customers" },
      { href: "/admin/blocklist", label: "Blocklist" },
    ],
  },
  {
    label: "Catalog",
    links: [
      { href: "/admin/products", label: "Products" },
      { href: "/admin/stock", label: "Stock" },
      { href: "/admin/categories", label: "Categories" },
    ],
  },
  {
    label: "Store",
    links: [
      { href: "/admin/home", label: "Home content" },
      { href: "/admin/content", label: "Content pages" },
      { href: "/admin/delivery", label: "Delivery" },
      { href: "/admin/coupons", label: "Coupons" },
      { href: "/admin/payments", label: "Payments" },
      { href: "/admin/settings", label: "Settings" },
    ],
  },
  {
    label: "System Admin",
    systemAdminOnly: true,
    links: [
      { href: "/admin/users", label: "Staff" },
      { href: "/admin/audit", label: "Audit log" },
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
