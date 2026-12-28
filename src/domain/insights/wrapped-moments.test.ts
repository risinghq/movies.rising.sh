import { describe, expect, it } from "vite-plus/test";
import type { WatchHistoryRow } from "@/domain/tracking/watch-history";
import { buildWrappedSummary } from "./wrapped";

const MINUTE = 60_000;

function play(over: Partial<WatchHistoryRow> & { mediaId: string }): WatchHistoryRow {
  return {
    id: `${over.mediaId}-${over.watchedAt ?? 0}-${over.episodeNumber ?? 0}`,
    mediaType: "movie",
    title: over.mediaId,
    slug: over.mediaId,
    posterPath: null,
    backdropPath: null,
    releaseDate: null,
    runtime: 100,
    score100: null,
    watchedAt: Date.parse("2026-03-01T12:00:00Z"),
    watchedOn: "2026-03-01",
    utcOffsetMinutes: 0,
    seasonNumber: null,
    episodeNumber: null,
    importId: null,
    voteAverage: null,
    voteCount: null,
    ...over,
  };
}

const moments = (watchRows: WatchHistoryRow[]) =>
  buildWrappedSummary(
    { watchRows, episodeRows: [], genresByMedia: new Map(), castRows: [], crewRows: [] },
    2026,
  ).moments;

describe("first and last", () => {
  it("orders by the instant, not by input order", () => {
    const result = moments([
      play({
        mediaId: "late",
        watchedAt: Date.parse("2026-09-01T12:00:00Z"),
        watchedOn: "2026-09-01",
      }),
      play({
        mediaId: "early",
        watchedAt: Date.parse("2026-01-05T12:00:00Z"),
        watchedOn: "2026-01-05",
      }),
    ]);
    expect(result.first?.title.title).toBe("early");
    expect(result.first?.date).toBe("2026-01-05");
    expect(result.last?.title.title).toBe("late");
  });
});

describe("rewatches", () => {
  it("counts a repeated movie and a repeated episode, not different episodes of a show", () => {
    const result = moments([
      play({ mediaId: "film", watchedAt: 1 }),
      play({ mediaId: "film", watchedAt: 2 }),
      play({ mediaId: "film", watchedAt: 3 }),
      play({ mediaId: "show", mediaType: "show", seasonNumber: 1, episodeNumber: 1, watchedAt: 4 }),
      play({ mediaId: "show", mediaType: "show", seasonNumber: 1, episodeNumber: 2, watchedAt: 5 }),
      play({ mediaId: "show", mediaType: "show", seasonNumber: 1, episodeNumber: 2, watchedAt: 6 }),
    ]);
    expect(result.rewatches.extraPlays).toBe(3);
    expect(result.rewatches.titles.map((r) => [r.title.title, r.extraPlays])).toEqual([
      ["film", 2],
      ["show", 1],
    ]);
  });
});

describe("biggest binge", () => {
  it("is the show with the most episodes in one local day, and needs three", () => {
    const episodes = (n: number, day: string) =>
      Array.from({ length: n }, (_, i) =>
        play({
          mediaId: "show",
          mediaType: "show",
          seasonNumber: 1,
          episodeNumber: i + 1,
          watchedAt: Date.parse(`${day}T12:00:00Z`) + i * MINUTE,
          watchedOn: day,
        }),
      );
    expect(moments(episodes(2, "2026-02-01")).binge).toBeNull();
    const binge = moments([...episodes(3, "2026-02-01"), ...episodes(5, "2026-02-09")]).binge;
    expect(binge?.episodes).toBe(5);
    expect(binge?.date).toBe("2026-02-09");
  });
});

describe("hot take", () => {
  const rated = (mediaId: string, score100: number, voteAverage: number, voteCount: number) =>
    play({ mediaId, score100, voteAverage, voteCount });

  it("picks the largest gap from the crowd and ignores titles with few votes", () => {
    const result = moments([
      rated("agree", 80, 8.0, 5000),
      rated("hated", 20, 7.5, 5000),
      rated("obscure", 100, 2.0, 12),
    ]);
    expect(result.hotTake?.title.title).toBe("hated");
    expect(result.hotTake?.gap).toBe(-55);
    expect(result.tasteGap).toBeNull();
  });

  it("reports no hot take when you agree with the crowd", () => {
    expect(moments([rated("a", 80, 7.5, 5000), rated("b", 70, 7.2, 5000)]).hotTake).toBeNull();
  });

  it("averages the gap once enough titles are rated", () => {
    const result = moments(["a", "b", "c", "d", "e"].map((id) => rated(id, 90, 7.0, 5000)));
    expect(result.tasteGap).toBe(20);
  });
});

describe("watch clock", () => {
  it("uses the viewer's local hour, counts one session per day and hour, and skips imports", () => {
    const at = (iso: string, over: Partial<WatchHistoryRow> = {}) =>
      play({
        mediaId: `t-${iso}-${over.importId ?? ""}`,
        watchedAt: Date.parse(iso),
        watchedOn: "2026-03-01",
        ...over,
      });
    const clock = moments([
      // 02:30 UTC at UTC-5 is 21:30 local.
      at("2026-03-02T02:30:00Z", { utcOffsetMinutes: -300 }),
      // Two plays in the same local hour are one session.
      at("2026-03-02T02:40:00Z", { utcOffsetMinutes: -300 }),
      at("2026-03-02T09:00:00Z", { importId: "batch" }),
    ]).clock;
    expect(clock[21]).toBe(1);
    expect(clock.reduce((sum, n) => sum + n, 0)).toBe(1);
  });
});
