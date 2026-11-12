import { UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { AuthFormCard } from "@/features/auth/components/AuthFormCard";
import { RegisterForm } from "@/features/auth/components/RegisterForm";
import { DEFAULT_AFTER_LOGIN, safeNext } from "@/features/auth/schemas";
import { register } from "@/features/auth/server/register";
import { getCustomer } from "@/features/auth/server/session";
import { whatsappHref } from "@/features/layout/links";
import { publicEnv } from "@/lib/env";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Create account", robots: { index: false, follow: false } };

// No breadcrumb on Register (AUTH.md section 5).
export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const { next } = await searchParams;
  const nextPath = typeof next === "string" ? safeNext(next) : undefined;
  if (await getCustomer()) redirect(nextPath ?? DEFAULT_AFTER_LOGIN);
  const loginHref = nextPath && nextPath !== DEFAULT_AFTER_LOGIN ? `/login?next=${encodeURIComponent(nextPath)}` : "/login";

  return (
    <AuthCard icon={UserPlus} title="Create New Account" subtitle="Register to get started">
      <AuthFormCard title="Register a new account">
        <RegisterForm
          action={register}
          turnstileSiteKey={publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? null}
          next={nextPath}
          whatsappHref={whatsappHref}
        />
      </AuthFormCard>
      <p className="text-center text-sm">
        Already have an account?{" "}
        <Link href={loginHref} className="font-semibold text-accent-text hover:underline">Sign in</Link>
      </p>
    </AuthCard>
  );
}
