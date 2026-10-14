import { redirect } from "next/navigation";
import { CodeForm } from "@/features/admin/components/CodeForm";
import { EnrolInstructions } from "@/features/admin/components/EnrolInstructions";
import { SignOutButton } from "@/features/admin/components/SignOutButton";
import { safeNextPath } from "@/features/admin/server/access";
import { signOut, verifyCode } from "@/features/admin/server/login";
import { getTwoFactorStep } from "@/features/admin/server/mfa";

export const metadata = { title: "Two-factor login" };

export default async function AdminVerifyPage({ searchParams }: PageProps<"/admin/login/verify">) {
  const { next } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;
  const step = await getTwoFactorStep();
  if (step.kind === "done") redirect(safeNextPath(nextPath));

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
      <h1 className="text-2xl font-semibold">{step.kind === "enrol" ? "Set up two-factor login" : "Enter your code"}</h1>
      {step.kind === "enrol" ? <EnrolInstructions qrCode={step.qrCode} secret={step.secret} /> : null}
      <CodeForm action={verifyCode} next={nextPath} submitLabel={step.kind === "enrol" ? "Turn on and continue" : "Continue"} />
      <SignOutButton action={signOut} label="Cancel and log out" />
    </div>
  );
}
