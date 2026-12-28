import { describe, expect, it } from "vitest";
import { buildWrappedSummary } from "@/domain/insights/wrapped";
import { buildStory, reactionTo } from "./story";

const row = (id: string, score100: number | null, releaseDate: string, watchedOn: string) => ({
  id: `w-${id}`,
  mediaId: id,
  mediaType: "movie" as const,
  title: id,
  slug: id,
  posterPath: null,
  backdropPath: null,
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
    expect(ids).toContain("top-titles");
    expect(ids).toContain("rhythm");
    expect(ids).toContain("genres");
    expect(ids).not.toContain("ratings");
    expect(ids).not.toContain("favorite");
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
    expect(byId.rhythm?.title).toBe("Mondays");
    expect(byId.ratings?.title).toBe("Most of your ratings land in the 71s");
    expect(byId["top-titles"]?.visual).toMatchObject({ kind: "ranking", imageShape: "poster" });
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
    expect(story.find((slide) => slide.id === "rhythm")?.title).not.toContain("around");
  });

  it("compares with last year and names genres seen for the first time", () => {
    const wrapped = build([row("a", 90, "2021-03-01", "2026-03-02")]);
    wrapped.history = {
      previous: { year: 2025, minutes: 50, watchCount: 1 },
      newGenres: ["Drama"],
    };
    const byId = Object.fromEntries(buildStory(wrapped).map((slide) => [slide.id, slide]));
    expect(byId.intro?.caption).toContain("100% more than 2025.");
    expect(byId.genres?.caption).toContain("New to you: Drama.");
    expect(byId.favorite?.soundtrackHref).toBe("https://open.spotify.com/search/a%20soundtrack");
  });

  it("asks which title won before it shows the ranking, with the answer among three", () => {
    const slides = buildStory(
      build(["a", "b", "c", "d"].map((id, n) => row(id, null, "2021-03-01", `2026-03-0${n + 1}`))),
    );
    const slide = slides.find((item) => item.id === "top-titles");
    const { guess, visual } = slide ?? {};
    expect(guess?.options).toHaveLength(3);
    expect(visual?.kind === "ranking" && guess?.options[guess.answer]?.label).toBe(
      visual?.kind === "ranking" ? visual.rows[0]?.label : null,
    );
  });

  it("reacts to a right pick and a wrong one, and stays quiet on a skip", () => {
    const guess = { question: "?", options: [], answer: 1, imageShape: "round" as const };
    expect(reactionTo(guess, 1)).toBe("You called it.");
    expect(reactionTo(guess, 0)).toBe("Not quite.");
    expect(reactionTo(guess, -1)).toBeNull();
    expect(reactionTo(guess, null)).toBeNull();
  });

  it("does not ask when fewer than three rows exist", () => {
    const slides = buildStory(build([row("a", null, "2021-03-01", "2026-03-02")]));
    expect(slides.some((slide) => slide.guess)).toBe(false);
  });

  it("plays a title's soundtrack on the slides about one title", () => {
    const byId = Object.fromEntries(
      buildStory(build([row("a", 95, "1994-05-01", "2026-01-05")])).map((slide) => [
        slide.id,
        slide,
      ]),
    );
    expect(byId.favorite?.musicTitle).toBe("a");
    expect(byId["top-titles"]?.musicTitle).toBe("a");
  });

  it("skips both comparisons for a first year", () => {
    const [intro, , genres] = buildStory(build([row("a", null, "2021-03-01", "2026-03-02")]));
    expect(intro?.caption).not.toContain("than");
    expect(genres?.caption).not.toContain("New to you");
  });
});
