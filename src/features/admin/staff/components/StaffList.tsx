import { ActionForm } from "../../components/ActionForm";
import { smallButtonClass } from "../../components/classes";
import type { FormResult } from "../../components/useActionForm";
import type { StaffRow } from "../server/queries";

type Action = (prev: FormResult, formData: FormData) => Promise<FormResult>;
type Props = {
  rows: StaffRow[];
  myUserId: string;
  actions: { setActive: Action; sendReset: Action; resetTwoFactor: Action; logOut: Action };
};

/** Staff with role, access and 2FA, and the per-person buttons (ADMIN.md 4.12). */
export function StaffList({ rows, myUserId, actions }: Props) {
  return (
    <ul className="flex flex-col divide-y divide-border border-y border-border text-sm">
      {rows.map((s) => {
        const isMe = s.userId === myUserId;
        const button = (action: Action, label: string, confirm?: string, extra?: Record<string, string>) => (
          <ActionForm action={action} confirm={confirm} className="flex flex-col items-start gap-1">
            <input type="hidden" name="userId" value={s.userId} />
            {Object.entries(extra ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
            <button type="submit" className={smallButtonClass}>{label}</button>
          </ActionForm>
        );
        return (
          <li key={s.userId} className="flex flex-col gap-2 py-3 md:flex-row md:items-start md:justify-between">
            <div className="flex flex-col">
              <span className="font-semibold">{s.fullName}{isMe ? " (you)" : ""}</span>
              <span className="break-all text-text-muted">{s.email}</span>
              <span className="flex flex-wrap gap-x-3 text-text-muted">
                <span>{s.isSystemAdmin ? "System Admin" : "Admin"}</span>
                <span className={s.active ? "text-success" : "text-danger"}>{s.active ? "Active" : "Deactivated"}</span>
                <span className={s.hasTwoFactor ? "" : "text-warning"}>{s.hasTwoFactor ? "2FA on" : "2FA not set up"}</span>
              </span>
            </div>
            {isMe ? null : (
              <div className="flex flex-wrap items-start gap-2">
                {s.active ? button(actions.logOut, "Log out", `Log ${s.fullName} out of every device?`) : null}
                {button(actions.sendReset, "Send password reset link", `Email ${s.email} a link to set a new password?`)}
                {button(actions.resetTwoFactor, "Reset 2FA", `Remove ${s.fullName}'s authenticator? They set up a new one at their next login.`)}
                {s.isSystemAdmin
                  ? null
                  : s.active
                    ? button(actions.setActive, "Deactivate", `Deactivate ${s.fullName}? They lose access on their next click.`, { active: "false" })
                    : button(actions.setActive, "Reactivate", undefined, { active: "true" })}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
