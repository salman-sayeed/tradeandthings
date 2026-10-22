"use client";

import { CircleAlert, CircleCheck, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

export type ToastInput = { tone?: "success" | "danger"; text: string; undo?: () => void };
type Toast = ToastInput & { id: number };

const ToastContext = createContext<((toast: ToastInput) => void) | null>(null);

/** Show a toast; null outside the admin shell (login pages), where forms show their own line. */
export const useToast = () => useContext(ToastContext);

/**
 * The toasts after a save (ADMIN-UI.md 3.7): bottom-right, bottom-centre on phones above any
 * sticky bar, 5 s (8 s with Undo). Errors stay next to the form; a toast is never the only message.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);
  const dismiss = useCallback((id: number) => setToasts((all) => all.filter((t) => t.id !== id)), []);
  const show = useCallback((toast: ToastInput) => {
    const id = nextId.current++;
    setToasts((all) => [...all.slice(-2), { ...toast, id }]);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-[var(--z-toast)] flex flex-col items-center gap-2 px-[var(--gutter)] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:items-end"
      >
        {toasts.map((t) => <ToastItem key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />)}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, toast.undo ? 8000 : 5000);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);
  const Icon = toast.tone === "danger" ? CircleAlert : CircleCheck;
  return (
    <div className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-md border border-border bg-bg py-2 pl-4 pr-1 text-sm shadow-popover animate-[toast-in_var(--duration-base)_var(--ease-standard)]">
      <Icon aria-hidden size={20} className={toast.tone === "danger" ? "shrink-0 text-danger" : "shrink-0 text-success"} />
      <p className="flex-1">{toast.text}</p>
      {toast.undo ? (
        <button type="button" onClick={() => { toast.undo?.(); onDismiss(); }} className="rounded-md px-2 py-1 font-semibold text-accent-text hover:bg-bg-subtle">
          Undo
        </button>
      ) : null}
      <button type="button" onClick={onDismiss} aria-label="Dismiss" className="flex size-9 items-center justify-center rounded-md text-text-muted hover:bg-bg-subtle">
        <X aria-hidden size={16} />
      </button>
    </div>
  );
}
