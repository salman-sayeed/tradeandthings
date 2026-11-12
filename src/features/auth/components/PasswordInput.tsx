"use client";

import { Eye, EyeOff, Lock } from "lucide-react";
import { useState } from "react";
import { AuthField } from "./AuthField";

type Props = {
  id: string;
  name: string;
  label: string;
  placeholder: string;
  autoComplete: "current-password" | "new-password";
  error?: string;
  hint?: string;
};

/** Password field with the lock icon and a show/hide eye button (AUTH.md section 3). */
export function PasswordInput(props: Props) {
  const [shown, setShown] = useState(false);
  return (
    <AuthField
      {...props}
      icon={Lock}
      type={shown ? "text" : "password"}
      required
      trailing={
        <button
          type="button"
          onClick={() => setShown((v) => !v)}
          aria-label={shown ? "Hide password" : "Show password"}
          className="flex min-h-11 items-center px-3 text-text-muted"
        >
          {shown ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
        </button>
      }
    />
  );
}
