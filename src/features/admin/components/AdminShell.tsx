import { Suspense } from "react";
import { OrderAlertsProvider } from "../alerts/components/OrderAlertsProvider";
import { getUnconfirmedCount } from "../alerts/server/actions";
import { navGroupsFor } from "../nav";
import { signOut } from "../server/login";
import { AdminMenuPanel } from "./AdminMenuPanel";
import { AdminTopBar } from "./AdminTopBar";
import { SavedToast } from "./SavedToast";
import { ToastProvider } from "./Toaster";
import { UnsavedProvider } from "./UnsavedChanges";

type Props = { staffName: string; roles: string[]; children: React.ReactNode };

/**
 * Panel layout for every staff screen (ADMIN-UI.md section 2): a fixed sidebar from 1024 px,
 * a sticky top bar (menu drawer below 1024 px), toasts and the unsaved-changes guard. One
 * order-count check feeds both badges (ADMIN.md 4.2).
 */
export function AdminShell({ staffName, roles, children }: Props) {
  const groups = navGroupsFor(roles);
  const roleLabel = roles.includes("system_admin") ? "System Admin" : "Admin";
  return (
    <OrderAlertsProvider getCount={getUnconfirmedCount}>
      <ToastProvider>
        <UnsavedProvider>
          <div className="flex min-h-dvh flex-col bg-bg-subtle">
            <a href="#main" className="sr-only z-[var(--z-toast)] rounded-md bg-bg px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:left-4 focus:top-2">
              Skip to content
            </a>
            <aside className="fixed inset-y-0 left-0 z-[var(--z-navbar)] hidden w-[var(--admin-sidebar-w)] border-r border-border bg-bg lg:block">
              <AdminMenuPanel groups={groups} />
            </aside>
            <div className="flex min-w-0 flex-1 flex-col lg:pl-[var(--admin-sidebar-w)]">
              <AdminTopBar staffName={staffName} roleLabel={roleLabel} signOut={signOut} menu={<AdminMenuPanel groups={groups} showLogo={false} />} />
              <main id="main" tabIndex={-1} className="mx-auto flex w-full min-w-0 max-w-[var(--admin-content-max)] flex-1 flex-col gap-6 px-[var(--gutter)] pb-10 pt-6 outline-none">
                {children}
              </main>
            </div>
          </div>
          <Suspense fallback={null}><SavedToast /></Suspense>
        </UnsavedProvider>
      </ToastProvider>
    </OrderAlertsProvider>
  );
}
