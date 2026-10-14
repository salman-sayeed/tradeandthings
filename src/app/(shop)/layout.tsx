// Storefront shell. The navbar and footer are added here by their own tasks
// (docs/layouts/NAVBAR.md, docs/layouts/FOOTER.md). Never read cookies here.
export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return <main className="flex-1">{children}</main>;
}
