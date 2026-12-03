import type { LibraryStatus } from "./library-status";

type RotationEntry = { status: LibraryStatus; lastWatchedAt: number | null };

const DAY_MS = 24 * 60 * 60 * 1000;

// A title is in rotation when a dated play falls inside this window. Older
// in-progress titles stay in the library under "watching" but leave the home
// row, so an imported history of abandoned shows does not crowd it.
export const ROTATION_WINDOW_MS = 90 * DAY_MS;

export const ROTATION_LIMIT = 12;

/** In-progress titles played recently, most recent first. Undated plays never count. */
export function continueWatching<T extends RotationEntry>(entries: readonly T[], now: number): T[] {
  return entries
    .filter(
      (entry) =>
        entry.status === "watching" &&
        entry.lastWatchedAt !== null &&
        now - entry.lastWatchedAt <= ROTATION_WINDOW_MS,
    )
    .sort((a, b) => b.lastWatchedAt! - a.lastWatchedAt!)
    .slice(0, ROTATION_LIMIT);
}
