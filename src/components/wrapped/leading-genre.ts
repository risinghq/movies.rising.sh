import type { WrappedSummary } from "@/domain/insights/wrapped";

type Genre = WrappedSummary["topGenres"][number];

/** The genre a year came back to, or null when it held one title or shared the top. */
export function leadingGenre({ topGenres }: WrappedSummary): Genre | null {
  const [first, second] = topGenres;
  if (!first || first.titleCount < 2 || first.share === second?.share) return null;
  return first;
}
