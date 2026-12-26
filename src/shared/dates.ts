// UTC, so the Worker and every browser render the same day, and a calendar day
// (YYYY-MM-DD) never shifts to the one before it west of Greenwich.
const dayFormat = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "Dec 25, 2026", from a calendar day or an instant. */
export function dayText(day: string | number | Date): string {
  return dayFormat.format(new Date(day));
}
