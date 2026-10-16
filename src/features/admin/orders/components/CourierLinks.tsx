import { CopyButton } from "../../components/CopyButton";
import { COURIERS, courierLink } from "../couriers";

type Props = { phone: string };

/** Courier history (ADMIN.md 4.11, links only for now): open each courier's panel to check the number. */
export function CourierLinks({ phone }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <span>Courier check:</span>
      {COURIERS.map((c) => (
        <a key={c.name} href={courierLink(c, phone)} target="_blank" rel="noopener noreferrer" className="text-accent-text underline">
          {c.name}
        </a>
      ))}
      <CopyButton value={phone} label="Copy phone" />
    </div>
  );
}
