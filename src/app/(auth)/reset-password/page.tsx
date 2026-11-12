import { LockKeyhole } from "lucide-react";
import type { Metadata } from "next";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { ResetPasswordForm } from "@/features/auth/components/ResetPasswordForm";
import { completePasswordReset } from "@/features/auth/server/resetPassword";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Set a new password",
  robots: { index: false, follow: false },
  // The link carries a one-time token: never leak it to other sites.
  referrer: "no-referrer",
};

// Opened from the reset email: /reset-password?token_hash=…&type=recovery. Nothing is used on
// load (mail scanners open links); the form uses the token on submit.
export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token_hash, type } = await searchParams;
  const tokenHash = typeof token_hash === "string" && type === "recovery" && token_hash.length <= 512 ? token_hash : null;
  return (
    <AuthCard icon={LockKeyhole} title="Set a new password">
      <ResetPasswordForm action={completePasswordReset} tokenHash={tokenHash} />
    </AuthCard>
  );
}
