type Props = {
  /** SVG data URL from Supabase. */
  qrCode: string;
  /** The same secret as text, for typing into the app instead of scanning. */
  secret: string;
};

/** First login: scan the QR code with an authenticator app. */
export function EnrolInstructions({ qrCode, secret }: Props) {
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p>
        Two-factor login is required. Scan this code with Google Authenticator, Microsoft Authenticator or Authy,
        then enter the 6-digit code the app shows.
      </p>
      <img src={qrCode} alt="QR code for your authenticator app" width={200} height={200}
        className="self-center rounded-sm border border-border bg-bg" />
      <p className="text-text-muted">
        Can&apos;t scan? Enter this key in the app: <code className="break-all font-semibold">{secret}</code>
      </p>
    </div>
  );
}
