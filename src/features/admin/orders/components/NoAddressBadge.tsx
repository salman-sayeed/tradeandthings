import { StatusBadge } from "../../components/StatusBadge";

/** The customer left the address empty (optional since Oct 24): staff phone them for it. */
export function NoAddressBadge() {
  return <StatusBadge tone="warning" label="No address, call the customer" />;
}
