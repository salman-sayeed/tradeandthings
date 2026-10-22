"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useEffect, useRef } from "react";
import { iconButtonClass } from "./classes";
import type { FormAction } from "./RowActionButton";
import { useToast } from "./Toaster";
import { useActionForm } from "./useActionForm";

type Props = { move: FormAction; field: string; id: string | number; name: string; position: number; isFirst: boolean; isLast: boolean };

/**
 * Up and down for lists whose order shows in the shop (ADMIN-UI.md 3.3). Each press posts
 * { id, direction }; the server swaps sort_order with the neighbour. Focus follows the row.
 */
export function ReorderButtons({ move, field, id, name, position, isFirst, isLast }: Props) {
  const pressed = useRef<"up" | "down" | null>(null);
  const refocus = useRef(false);
  const up = useRef<HTMLButtonElement>(null);
  const down = useRef<HTMLButtonElement>(null);
  const toast = useToast();
  const { state, pending, formRef, onSubmit } = useActionForm(move, { error: null }, {
    reset: false,
    onSaved: () => {
      refocus.current = true;
    },
  });
  // After the refresh this row sits one place up or down: keep focus on its button (the other one at an end).
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    const wanted = pressed.current === "up" ? up.current : down.current;
    (wanted && !wanted.disabled ? wanted : pressed.current === "up" ? down.current : up.current)?.focus();
  }, [position]);
  useEffect(() => {
    if (state.error) toast?.({ tone: "danger", text: state.error });
  }, [state, toast]);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex items-center">
      <input type="hidden" name={field} value={id} />
      <button ref={up} type="submit" name="direction" value="up" disabled={isFirst || pending}
        onClick={() => (pressed.current = "up")} aria-label={`Move ${name} up`} className={iconButtonClass}>
        <ArrowUp aria-hidden size={18} />
      </button>
      <button ref={down} type="submit" name="direction" value="down" disabled={isLast || pending}
        onClick={() => (pressed.current = "down")} aria-label={`Move ${name} down`} className={iconButtonClass}>
        <ArrowDown aria-hidden size={18} />
      </button>
    </form>
  );
}
