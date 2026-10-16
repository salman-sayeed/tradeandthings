// The login steps sit outside the panel: no menu, just the form.
export default function AdminLoginLayout({ children }: { children: React.ReactNode }) {
  return <main className="container-page flex flex-1 flex-col py-6">{children}</main>;
}
