import { formatDateTime, formatRelative } from "@/lib/format-date";

/** "12 min ago", with the exact Dhaka time on hover and for screen readers' time element. */
export function TimeAgo({ iso }: { iso: string }) {
  return <time dateTime={iso} title={formatDateTime(iso)}>{formatRelative(iso)}</time>;
}
