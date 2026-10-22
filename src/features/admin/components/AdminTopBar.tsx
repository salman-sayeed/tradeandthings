import { AdminMobileMenu } from "./AdminMobileMenu";
import { SectionLabel } from "./SectionLabel";
import { StaffMenu } from "./StaffMenu";

type Props = { staffName: string; roleLabel: string; signOut: () => Promise<void>; menu: React.ReactNode };

/** The sticky bar above every admin page (ADMIN-UI.md 2.3): menu button on phones, where you are, who you are. */
export function AdminTopBar({ staffName, roleLabel, signOut, menu }: Props) {
  return (
    <header className="sticky top-0 z-[var(--z-navbar)] flex h-[var(--admin-topbar-h)] items-center gap-2 border-b border-border bg-bg pl-1 pr-2 sm:px-[var(--gutter)] lg:pl-[var(--gutter)]">
      <AdminMobileMenu>{menu}</AdminMobileMenu>
      <SectionLabel />
      <StaffMenu staffName={staffName} roleLabel={roleLabel} signOut={signOut} />
    </header>
  );
}
