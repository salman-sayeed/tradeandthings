import { CircleUserRound } from "lucide-react";

/** The one default avatar (owner: no profile pictures, ACCOUNT.md section 3). */
export function AccountAvatar({ size = 40 }: { size?: number }) {
  return (
    <span aria-hidden className="flex shrink-0 items-center justify-center rounded-full bg-bg-subtle text-text-muted"
      style={{ width: size, height: size }}>
      <CircleUserRound size={Math.round(size * 0.6)} />
    </span>
  );
}
