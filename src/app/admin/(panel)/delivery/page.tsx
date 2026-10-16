import { PageHeader } from "@/features/admin/components/PageHeader";
import { CityThanasForm } from "@/features/admin/delivery/components/CityThanasForm";
import { ZoneForm } from "@/features/admin/delivery/components/ZoneForm";
import { saveCityThanas, saveZone } from "@/features/admin/delivery/server/actions";
import { getDeliverySettings } from "@/features/admin/delivery/server/queries";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Delivery" };

// Delivery zones and which Dhaka thanas are "city" (docs/ADMIN.md 4.10, CHECKOUT.md 5).
export default async function AdminDeliveryPage() {
  await requireStaff();
  const { zones, cityZone, dhakaAreas } = await getDeliverySettings();
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Delivery" />
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Zones and charges</h2>
        {zones.map((z) => <ZoneForm key={z.id} zone={z} action={saveZone} />)}
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Dhaka city thanas</h2>
        <p className="text-sm text-text-muted">
          Match the courier&apos;s own &quot;Inside Dhaka&quot; list: the courier charges the shop by its list. The rest of Dhaka district is outside.
        </p>
        {cityZone && dhakaAreas?.length ? (
          <CityThanasForm zoneName={cityZone.name} areas={dhakaAreas} action={saveCityThanas} />
        ) : (
          <p className="text-sm text-warning">The Dhaka district and its areas are not in the database yet, so there is nothing to tick.</p>
        )}
      </section>
    </div>
  );
}
