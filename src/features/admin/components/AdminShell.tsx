import { OrderAlertsProvider } from "../alerts/components/OrderAlertsProvider";
import { getUnconfirmedCount } from "../alerts/server/actions";
import { navGroupsFor } from "../nav";
import { signOut } from "../server/login";
import { AdminMenuPanel } from "./AdminMenuPanel";
import { AdminMobileMenu } from "./AdminMobileMenu";

type Props = { staffName: string; roles: string[]; children: React.ReactNode };

/**
 * Panel layout for every staff screen (ADMIN.md section 1): a fixed sidebar from 1024 px, a top
 * bar with a menu drawer below it. One order-count check feeds both badges (4.2).
 */
export function AdminShell({ staffName, roles, children }: Props) {
  const groups = navGroupsFor(roles);
  return (
    <OrderAlertsProvider getCount={getUnconfirmedCount}>
      <aside className="fixed inset-y-0 left-0 z-[var(--z-navbar)] hidden w-64 border-r border-border bg-bg lg:block">
        <AdminMenuPanel groups={groups} staffName={staffName} signOut={signOut} />
      </aside>
      <AdminMobileMenu>
        <AdminMenuPanel groups={groups} staffName={staffName} signOut={signOut} showLogo={false} />
      </AdminMobileMenu>
      <main className="flex min-w-0 flex-col gap-6 px-[var(--gutter)] py-6 lg:ml-64">{children}</main>
    </OrderAlertsProvider>
  );
}
