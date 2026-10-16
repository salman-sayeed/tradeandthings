import { PageHeader } from "@/features/admin/components/PageHeader";
import { AlertSwitch } from "@/features/admin/alerts/components/AlertSwitch";
import { isPushSubscriptionSaved, removePushSubscription, savePushSubscription, sendTestPush } from "@/features/admin/alerts/server/actions";
import { DashboardCounts } from "@/features/admin/dashboard/components/DashboardCounts";
import { getDashboardCounts } from "@/features/admin/dashboard/server/queries";
import { requireStaff } from "@/features/admin/server/session";
import { publicEnv } from "@/lib/env";

export const metadata = { title: "Dashboard" };

// Landing page after login (docs/ADMIN.md 4.1): counts that open filtered lists, and the
// order alert switch for this device (4.2).
export default async function AdminDashboardPage() {
  const staff = await requireStaff();
  const counts = await getDashboardCounts();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Dashboard" />
      <p className="text-sm text-text-muted">Signed in as {staff.fullName}</p>
      <DashboardCounts counts={counts} />
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Order alerts</h2>
        <AlertSwitch
          vapidPublicKey={publicEnv.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null}
          save={savePushSubscription}
          remove={removePushSubscription}
          isSaved={isPushSubscriptionSaved}
          test={sendTestPush}
        />
      </section>
    </div>
  );
}
