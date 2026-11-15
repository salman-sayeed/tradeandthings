import { cardClass } from "../../components/classes";
import { CopyButton } from "../../components/CopyButton";
import { StatusBadge } from "../../components/StatusBadge";
import { TimeAgo } from "../../components/TimeAgo";
import type { AccountRow } from "../server/queries";

type Props = { account: AccountRow; children?: React.ReactNode };

/** One customer account in the release-phone search (AUTH.md section 9): who holds the number. */
export function AccountCard({ account: a, children }: Props) {
  return (
    <li className={`${cardClass} flex flex-col gap-3 p-4`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-semibold">{a.name} <span className="font-normal text-text-muted">· {a.email}</span></p>
        <span className="text-sm text-text-muted">Account since <TimeAgo iso={a.createdAt} /></span>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {a.phone ? (
          <>
            <a href={`tel:${a.phone}`} className="font-semibold text-accent-text underline">{a.phone}</a>
            <CopyButton compact value={a.phone} label={`Copy ${a.phone}`} />
          </>
        ) : (
          <StatusBadge tone="warning" label={a.phoneRequired ? "Phone released: waiting for a new one" : "No phone yet"} />
        )}
        {a.providers.includes("google") ? <StatusBadge label="Google login" /> : null}
      </div>
      {children}
    </li>
  );
}
