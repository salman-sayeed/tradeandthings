// Dates for staff screens, always in Bangladesh time whatever the server's zone (UTC on Vercel).
const dateTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
});
const dateOnly = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", year: "numeric" });

/** "16 Oct 2026, 14:05" */
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));

/** "16 Oct 2026" (a timestamp, or a plain yyyy-mm-dd date column) */
export const formatDate = (value: string) => dateOnly.format(new Date(value.length === 10 ? `${value}T12:00:00+06:00` : value));

/** Today's date in Dhaka as yyyy-mm-dd (default for date inputs). */
export const todayInDhaka = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date());
