/** Due dates are stored in UTC and shown in the user's local time zone. */
export function formatRelativeDay(iso: string, nowIso: string): string {
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(new Date(iso)) - startOfDay(new Date(nowIso))) / 86_400_000);
  if (days <= 0) return "heute";
  if (days === 1) return "morgen";
  if (days === 2) return "übermorgen";
  if (days < 7) return `in ${days} Tagen`;
  return `am ${new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "long" }).format(new Date(iso))}`;
}
