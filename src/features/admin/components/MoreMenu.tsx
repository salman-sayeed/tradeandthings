import { Ellipsis } from "lucide-react";
import { iconButtonClass } from "./classes";
import { MenuButton } from "./MenuButton";
import { RowActionButton, type RowAction } from "./RowActionButton";

type Props = { label: string; items: RowAction[] };

/** The "More" menu of a row or a page header ("More actions for TT-48291"). */
export function MoreMenu({ label, items }: Props) {
  if (!items.length) return null;
  return (
    <MenuButton label={label} triggerClassName={iconButtonClass} trigger={<Ellipsis aria-hidden size={20} />}>
      {items.map((item) => <RowActionButton key={item.label} item={item} variant="menu" />)}
    </MenuButton>
  );
}
