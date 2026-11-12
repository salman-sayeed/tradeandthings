import { KeyRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { ForgotPasswordForm } from "@/features/auth/components/ForgotPasswordForm";
import { requestPasswordReset } from "@/features/auth/server/resetPassword";
import { publicEnv } from "@/lib/env";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Forgot password", robots: { index: false, follow: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthCard icon={KeyRound} title="Forgot password?" subtitle="Enter your email and we will send you a reset link">
      <ForgotPasswordForm action={requestPasswordReset} turnstileSiteKey={publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? null} />
      <p className="text-center text-sm">
        <Link href="/login" className="font-semibold text-accent-text hover:underline">Back to login</Link>
      </p>
    </AuthCard>
  );
}
