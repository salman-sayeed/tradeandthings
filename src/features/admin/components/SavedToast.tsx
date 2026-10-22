"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useToast } from "./Toaster";

/** After a save that redirects (a new product), the next page gets ?saved=1: toast once, then drop it. */
export function SavedToast() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const saved = params.get("saved");
  useEffect(() => {
    if (!saved) return;
    toast?.({ text: "Saved." });
    const rest = new URLSearchParams(params);
    rest.delete("saved");
    router.replace(rest.size ? `${pathname}?${rest}` : pathname, { scroll: false });
  }, [saved, params, pathname, router, toast]);
  return null;
}
