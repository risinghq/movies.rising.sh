import { describe, expect, it } from "vite-plus/test";
import { continueWatching, ROTATION_LIMIT, ROTATION_WINDOW_MS } from "./continue-watching";
import type { LibraryStatus } from "./library-status";

const NOW = Date.UTC(2026, 11, 3);
const DAY = 24 * 60 * 60 * 1000;

function entry(id: string, status: LibraryStatus, lastWatchedAt: number | null) {
  return { id, status, lastWatchedAt };
}

describe("continueWatching", () => {
  it("keeps recent in-progress titles, newest play first", () => {
    const rows = [
      entry("older", "watching", NOW - 30 * DAY),
      entry("stale", "watching", NOW - ROTATION_WINDOW_MS - DAY),
      entry("undated", "watching", null),
      entry("paused", "paused", NOW - DAY),
      entry("done", "completed", NOW - DAY),
      entry("newest", "watching", NOW - DAY),
      entry("edge", "watching", NOW - ROTATION_WINDOW_MS),
    ];
    expect(continueWatching(rows, NOW).map((row) => row.id)).toEqual(["newest", "older", "edge"]);
  });

  it("caps the row", () => {
    const rows = Array.from({ length: ROTATION_LIMIT + 3 }, (_, i) =>
      entry(`e${i}`, "watching", NOW - i * DAY),
    );
    expect(continueWatching(rows, NOW)).toHaveLength(ROTATION_LIMIT);
  });
});
