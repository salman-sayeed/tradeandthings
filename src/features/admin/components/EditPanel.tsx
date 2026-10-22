"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { iconButtonClass } from "./classes";
import { useConfirmLeave } from "./UnsavedChanges";

type Props = {
  title: string;
  /** The same list URL without ?edit= or ?new= */
  closeHref: string;
  children: React.ReactNode;
};

/**
 * Side panel for one small item (ADMIN-UI.md 3.6), opened by ?edit=<id> or ?new=1 so Back closes
 * it and the server loads only that item. 480 px from the right, full screen on phones.
 */
export function EditPanel({ title, closeHref, children }: Props) {
  const router = useRouter();
  const confirmLeave = useConfirmLeave();
  const titleId = useId();
  const close = async () => {
    if (await confirmLeave()) router.replace(closeHref, { scroll: false });
  };
  return (
    <Dialog open onClose={close} labelledBy={titleId} className="panel-in ml-auto h-dvh w-full shadow-popover sm:max-w-[480px]">
      <div className="flex h-[var(--admin-topbar-h)] shrink-0 items-center justify-between gap-3 border-b border-border pl-5 pr-2">
        <h2 id={titleId} className="truncate text-lg font-semibold">{title}</h2>
        <button type="button" onClick={close} aria-label="Close" className={iconButtonClass}>
          <X aria-hidden size={20} />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-5">{children}</div>
    </Dialog>
  );
}
