import { describe, expect, it } from "vitest";
import { buildWrappedSummary } from "@/domain/insights/wrapped";
import { buildStory } from "./story";

const row = (id: string, score100: number | null, releaseDate: string, watchedOn: string) => ({
  id: `w-${id}`,
  mediaId: id,
  mediaType: "movie" as const,
  title: id,
  slug: id,
  posterPath: null,
  releaseDate,
  runtime: 100,
  score100,
  watchedAt: 0,
  watchedOn,
  utcOffsetMinutes: 0,
  seasonNumber: null,
  episodeNumber: null,
  importId: null,
  voteAverage: null,
  voteCount: null,
});

const build = (watchRows: ReturnType<typeof row>[]) =>
  buildWrappedSummary(
    {
      watchRows,
      episodeRows: [],
      genresByMedia: new Map([["a", ["Drama"]]]),
      castRows: [],
      crewRows: [],
    },
    2026,
  );

describe("buildStory", () => {
  it("tells nothing for a year without watches", () => {
    expect(buildStory(build([]))).toEqual([]);
  });

  it("leaves out slides with nothing to say", () => {
    const ids = buildStory(build([row("a", null, "2021-03-01", "2026-03-02")])).map(
      (slide) => slide.id,
    );
    expect(ids).toContain("intro");
    expect(ids).toContain("weekday");
    expect(ids).toContain("genres");
    expect(ids).not.toContain("streak");
    expect(ids).not.toContain("ratings");
    expect(ids).not.toContain("favorite");
    expect(ids).not.toContain("decades");
    expect(ids).not.toContain("actors");
  });

  it("names the favorite, the busiest weekday and the rating habit", () => {
    const story = buildStory(
      build([
        row("a", 95, "1994-05-01", "2026-01-05"),
        row("b", 72, "1999-01-01", "2026-01-12"),
        row("c", 75, "2021-03-01", "2026-03-02"),
      ]),
    );
    const byId = Object.fromEntries(story.map((slide) => [slide.id, slide]));
    expect(byId.favorite?.title).toBe("a");
    expect(byId.weekday?.title).toBe("Mondays are your day");
    expect(byId.ratings?.title).toBe("Most of your ratings land in the 71s");
    expect(byId.decades?.visual).toMatchObject({ kind: "histogram" });
  });

  it("ends on an archetype and names a rewatcher", () => {
    const plays = [0, 1, 2, 3].map((n) => ({
      ...row("a", null, "2021-03-01", "2026-03-02"),
      id: `w-a-${n}`,
      watchedAt: n * 86_400_000,
    }));
    const story = buildStory(build(plays));
    const last = story[story.length - 1];
    expect(last?.id).toBe("archetype");
    expect(last?.title).toBe("The Rewatcher");
    expect(story.map((slide) => slide.id)).toContain("rewatches");
  });

  it("calls a movies-only year cinephile and skips the clock for a thin year", () => {
    const story = buildStory(
      build([
        row("a", null, "2021-03-01", "2026-03-02"),
        row("b", null, "2021-03-01", "2026-03-03"),
      ]),
    );
    expect(story[story.length - 1]?.title).toBe("The Cinephile");
    expect(story.map((slide) => slide.id)).not.toContain("clock");
  });

  it("compares with last year and names genres seen for the first time", () => {
    const wrapped = build([row("a", 90, "2021-03-01", "2026-03-02")]);
    wrapped.history = {
      previous: { year: 2025, minutes: 50, watchCount: 1 },
      newGenres: ["Drama"],
    };
    const byId = Object.fromEntries(buildStory(wrapped).map((slide) => [slide.id, slide]));
    expect(byId["year-over-year"]?.title).toBe("100% more than 2025");
    expect(byId.discovery?.title).toBe("Drama was new to you");
    expect(byId.favorite?.soundtrackHref).toBe("https://open.spotify.com/search/a%20soundtrack");
  });

  it("skips both comparisons for a first year", () => {
    const ids = buildStory(build([row("a", null, "2021-03-01", "2026-03-02")])).map(
      (slide) => slide.id,
    );
    expect(ids).not.toContain("year-over-year");
    expect(ids).not.toContain("discovery");
  });
});
