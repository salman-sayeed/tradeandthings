import type { Metadata } from "next";

// Staff area: never indexed, never cached (docs/ADMIN.md section 1). Each page checks access
// itself with requireStaff(); this layout does not, because layouts do not re-run on every navigation.
export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
  // Lets staff add the admin to the Home Screen; iPhones only show order alerts from there (4.2).
  manifest: "/admin.webmanifest",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <main className="container-page flex flex-1 flex-col py-6">{children}</main>;
}
