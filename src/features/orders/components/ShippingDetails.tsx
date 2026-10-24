import { siteConfig } from "@/config/site";
import type { OrderView } from "../types";

export type ShippingDetailsProps = Pick<
  OrderView,
  "customerName" | "phoneMasked" | "address" | "districtName" | "areaName" | "note" | "paymentMethodLabel"
>;

/** Shipping details with the phone partly masked, plus the help line (TRACK-ORDER.md section 6). */
export function ShippingDetails(o: ShippingDetailsProps) {
  const rows: [string, string][] = [
    ["Customer", o.customerName],
    ["Phone", o.phoneMasked],
    ...(o.address ? ([["Address", o.address]] as [string, string][]) : []),
    ["District / Area", `${o.districtName}, ${o.areaName}`],
    ...(o.note ? ([["Order note", o.note]] as [string, string][]) : []),
    ["Payment method", o.paymentMethodLabel],
  ];
  const { phone, whatsapp } = siteConfig.contact;
  return (
    <section aria-labelledby="shipping-details-title" className="flex flex-col gap-2">
      <h2 id="shipping-details-title" className="text-xl font-semibold">Shipping details</h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-text-muted">{label}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-sm text-text-muted">
        Need help? Call <a href={`tel:${phone}`} className="text-accent-text underline">{phone}</a> or{" "}
        <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="text-accent-text underline">WhatsApp us</a>.
      </p>
    </section>
  );
}
