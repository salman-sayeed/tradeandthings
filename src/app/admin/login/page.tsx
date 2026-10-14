import { LoginForm } from "@/features/admin/components/LoginForm";
import { logIn } from "@/features/admin/server/login";
import { publicEnv } from "@/lib/env";

export const metadata = { title: "Staff login" };

export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  const { next } = await searchParams;
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
      <h1 className="text-2xl font-semibold">Staff login</h1>
      <LoginForm action={logIn} turnstileSiteKey={publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
        next={typeof next === "string" ? next : undefined} />
    </div>
  );
}
