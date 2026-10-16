import { ActionForm } from "@/features/admin/components/ActionForm";
import { inputClass, labelClass, primaryButtonClass } from "@/features/admin/components/classes";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { changePassword } from "@/features/admin/server/password";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Your password" };

// Choose a password after an invite or reset link, or change it any time.
export default async function AdminPasswordPage() {
  const staff = await requireStaff();
  return (
    <div className="flex max-w-sm flex-col gap-6">
      <PageHeader title="Your password" />
      <ActionForm action={changePassword} resetOnSave>
        <input type="email" name="username" autoComplete="username" value={staff.email} readOnly hidden />
        <label className={labelClass}>
          New password (at least 12 characters)
          <input name="password" type="password" required minLength={12} maxLength={72} autoComplete="new-password" className={inputClass} />
        </label>
        <label className={labelClass}>
          New password again
          <input name="confirm" type="password" required minLength={12} maxLength={72} autoComplete="new-password" className={inputClass} />
        </label>
        <div><button type="submit" className={primaryButtonClass}>Save password</button></div>
      </ActionForm>
    </div>
  );
}
