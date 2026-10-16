import { ActionForm } from "@/features/admin/components/ActionForm";
import { primaryButtonClass } from "@/features/admin/components/classes";
import { acceptEmailLink } from "@/features/admin/server/login";
import { emailLinkSchema } from "@/features/admin/staff/schemas";

export const metadata = { title: "Set your password" };

// Where invite and password reset emails land (docs/ADMIN.md 4.12). Before two-factor: the
// one-time token in the link is the permission, checked by Supabase in acceptEmailLink.
export default async function AdminSetPasswordPage({ searchParams }: PageProps<"/admin/login/set-password">) {
  const { token_hash, type } = await searchParams;
  const link = emailLinkSchema.safeParse({ tokenHash: token_hash, type });
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
      <h1 className="text-2xl font-semibold">{link.success && link.data.type === "invite" ? "Welcome to the admin" : "Set a new password"}</h1>
      {link.success ? (
        <ActionForm action={acceptEmailLink}>
          <input type="hidden" name="tokenHash" value={link.data.tokenHash} />
          <input type="hidden" name="type" value={link.data.type} />
          <p className="text-sm text-text-muted">Next you confirm your authenticator app, then choose your password.</p>
          <button type="submit" className={primaryButtonClass}>Continue</button>
        </ActionForm>
      ) : (
        <p className="text-sm text-danger">This link is incomplete. Open the link from the email again, or ask a System Admin to send a new one.</p>
      )}
    </div>
  );
}
