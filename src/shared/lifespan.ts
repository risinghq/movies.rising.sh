// TMDB dates are calendar days ("1970-05-10"). Date parses them as UTC
// midnight, so the arithmetic reads UTC fields to stay on the same day in
// every time zone.
function yearsBetween(from: string, to: Date): number | null {
  const start = new Date(from);
  if (Number.isNaN(start.getTime()) || Number.isNaN(to.getTime())) return null;
  let years = to.getUTCFullYear() - start.getUTCFullYear();
  const monthDiff = to.getUTCMonth() - start.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && to.getUTCDate() < start.getUTCDate())) years -= 1;
  return years >= 0 ? years : null;
}

/** "born 1970-05-10 (age 56)", "1930-01-01 to 2000-06-30 (aged 70)" or "died 2000-06-30". */
export function lifespanText(
  birthday: string | null,
  deathday: string | null,
  now: Date,
): string | null {
  if (!birthday) return deathday ? `died ${deathday}` : null;
  const age = yearsBetween(birthday, deathday ? new Date(deathday) : now);
  if (deathday) return `${birthday} to ${deathday}${age === null ? "" : ` (aged ${age})`}`;
  return `born ${birthday}${age === null ? "" : ` (age ${age})`}`;
}
