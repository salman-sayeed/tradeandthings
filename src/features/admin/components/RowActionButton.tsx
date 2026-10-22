import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { ActionForm } from "./ActionForm";
import { menuItemClass, smallButtonClass } from "./classes";
import type { ConfirmOptions } from "./ConfirmDialog";
import type { FormResult } from "./useActionForm";

export type FormAction = (prev: FormResult, formData: FormData) => Promise<FormResult>;

/** One thing to do with a row: a link, or a server action with hidden fields (and a confirm). */
export type RowAction = {
  label: string;
  href?: string;
  action?: FormAction;
  fields?: Record<string, string | number>;
  icon?: LucideIcon;
  danger?: boolean;
  confirm?: string | ConfirmOptions;
};

type Props = { item: RowAction; variant: "button" | "menu" };

/** A row action as a small button (the first one) or as a line in the More menu. */
export function RowActionButton({ item, variant }: Props) {
  const Icon = item.icon;
  const className = `${variant === "menu" ? `${menuItemClass} w-full` : smallButtonClass} ${item.danger ? "text-danger" : ""}`;
  const content = (
    <>
      {Icon ? <Icon aria-hidden size={16} strokeWidth={1.75} /> : null}
      {item.label}
    </>
  );
  // A full URL (the shop, a courier site) opens in a new tab.
  if (item.href?.startsWith("http")) return <a href={item.href} target="_blank" rel="noreferrer" className={className}>{content}</a>;
  if (item.href) return <Link href={item.href} className={className}>{content}</Link>;
  if (!item.action) return null;
  return (
    <ActionForm action={item.action} confirm={item.confirm} className="contents">
      {Object.entries(item.fields ?? {}).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
      <button type="submit" className={className}>{content}</button>
    </ActionForm>
  );
}
