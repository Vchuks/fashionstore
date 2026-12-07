// All admin dates are shown in Lagos time, whatever timezone the server runs in.
const TZ = "Africa/Lagos";

const dateTime = new Intl.DateTimeFormat("en-NG", {
  timeZone: TZ,
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});
const dayKeyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const weekday = new Intl.DateTimeFormat("en-NG", { timeZone: TZ, weekday: "short" });

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));
export const dayKey = (d: Date | string) => dayKeyFmt.format(new Date(d)); // e.g. 2026-12-04
export const weekdayLabel = (d: Date) => weekday.format(d);

// The last `n` days, oldest first, ending today. Call only at request time.
export function lastNDays(n: number): Date[] {
  const now = Date.now();
  return Array.from({ length: n }, (_, i) => new Date(now - (n - 1 - i) * 86_400_000));
}
