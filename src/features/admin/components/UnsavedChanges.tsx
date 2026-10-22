"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type RefObject } from "react";
import { ConfirmDialog } from "./ConfirmDialog";

type Guard = { setDirty: (key: string, dirty: boolean) => void; confirmLeave: () => Promise<boolean> };

const GuardContext = createContext<Guard | null>(null);

/** Ask before leaving while a form has unsaved changes; resolves true outside the provider. */
export const useConfirmLeave = () => useContext(GuardContext)?.confirmLeave ?? (async () => true);

/**
 * Unsaved-changes warning for the admin (ADMIN-UI.md 3.6). While any guarded form is dirty:
 * closing or reloading the tab asks (beforeunload), and in-app links, tabs and panel closes
 * open a ConfirmDialog first. The App Router has no navigation block, so links are caught in
 * the capture phase before Next's own handler.
 */
export function UnsavedProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const dirty = useRef(new Set<string>());
  const [asking, setAsking] = useState<((leave: boolean) => void) | null>(null);

  const confirmLeave = useCallback(
    () => (dirty.current.size ? new Promise<boolean>((resolve) => setAsking(() => resolve)) : Promise.resolve(true)),
    [],
  );
  const setDirty = useCallback((key: string, value: boolean) => {
    if (value) dirty.current.add(key);
    else dirty.current.delete(key);
  }, []);

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (dirty.current.size) event.preventDefault();
    };
    const onClick = (event: MouseEvent) => {
      if (!dirty.current.size || event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as HTMLElement).closest("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
      event.preventDefault();
      event.stopPropagation();
      void confirmLeave().then((leave) => {
        if (!leave) return;
        dirty.current.clear();
        router.push(url.pathname + url.search + url.hash);
      });
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [confirmLeave, router]);

  const answer = (leave: boolean) => {
    if (leave) dirty.current.clear();
    asking?.(leave);
    setAsking(null);
  };

  return (
    <GuardContext.Provider value={{ setDirty, confirmLeave }}>
      {children}
      <ConfirmDialog
        open={!!asking}
        title="Leave without saving?"
        body="Your changes on this page will be lost."
        confirmLabel="Leave"
        tone="danger"
        onConfirm={() => answer(true)}
        onCancel={() => answer(false)}
      />
    </GuardContext.Provider>
  );
}

/**
 * Track one form: dirty after any input, clean after markClean (a successful save or Discard).
 * Returns whether it is dirty now, for the Save bar.
 */
export function useUnsavedForm(formRef: RefObject<HTMLFormElement | null>, enabled: boolean) {
  const guard = useContext(GuardContext);
  const [dirty, setDirtyState] = useState(false);
  const key = useRef(Math.random().toString(36).slice(2));

  useEffect(() => {
    const form = formRef.current;
    if (!enabled || !form) return;
    const mark = () => {
      setDirtyState(true);
      guard?.setDirty(key.current, true);
    };
    form.addEventListener("input", mark);
    form.addEventListener("change", mark);
    const id = key.current;
    return () => {
      form.removeEventListener("input", mark);
      form.removeEventListener("change", mark);
      guard?.setDirty(id, false);
    };
  }, [formRef, enabled, guard]);

  const markClean = useCallback(() => {
    setDirtyState(false);
    guard?.setDirty(key.current, false);
  }, [guard]);

  return { dirty, markClean };
}
