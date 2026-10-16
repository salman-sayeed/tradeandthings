import { PageHeader } from "@/features/admin/components/PageHeader";
import { requireStaff } from "@/features/admin/server/session";
import { SellingSettingsForm } from "@/features/admin/settings/components/SellingSettingsForm";
import { saveSellingSettings } from "@/features/admin/settings/server/actions";
import { getSellingSettings } from "@/features/admin/settings/server/queries";

export const metadata = { title: "Settings" };

// Selling settings (docs/ADMIN.md 4.10). Hero slider settings are on Home content.
export default async function AdminSettingsPage() {
  await requireStaff();
  const values = await getSellingSettings();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Settings" />
      <SellingSettingsForm values={values} action={saveSellingSettings} />
    </div>
  );
}
