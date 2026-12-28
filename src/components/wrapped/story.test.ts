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
    expect(byId.rhythm?.title).toBe("Mondays were for watching");
    expect(byId.ratings?.title).toBe("most of your scores land between 71 and 80");
    expect(byId["top-titles"]?.scene.kind).toBe("columns");
  });

  it("names every weekday, month and score that shares the top", () => {
    const story = buildStory(
      build([row("a", 65, "1994-05-01", "2026-01-05"), row("b", 75, "1999-01-01", "2026-02-03")]),
    );
    const byId = Object.fromEntries(story.map((slide) => [slide.id, slide]));
    expect(byId.rhythm?.title).toBe("Mondays and Tuesdays were for watching");
    expect(byId.rhythm?.caption).toContain("January and February were your busiest months.");
    expect(byId.ratings?.title).toBe("most of your scores land between 61 and 80");
  });

  it("singles nothing out when too many share the top", () => {
    const watches = [15, 35, 55, 75].map((score, n) =>
      row(`film-${n}`, score, "2021-03-01", `2026-0${n + 1}-0${n + 5}`),
    );
    const story = buildStory(build(watches));
    const byId = Object.fromEntries(story.map((slide) => [slide.id, slide]));
    expect(byId.rhythm?.caption).toContain("no month stood out.");
    expect(byId.ratings?.title).toBe("no score stood out");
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
    expect(last?.title).toBe("the rewatcher");
    expect(story.map((slide) => slide.id)).toContain("rewatches");
  });

  it("calls a movies-only year cinephile and skips the clock for a thin year", () => {
    const story = buildStory(
      build([
        row("a", null, "2021-03-01", "2026-03-02"),
        row("b", null, "2021-03-01", "2026-03-03"),
      ]),
    );
    expect(story[story.length - 1]?.title).toBe("the cinephile");
    expect(story.find((slide) => slide.id === "rhythm")?.caption).not.toContain("around");
  });

  it("compares with last year and names genres seen for the first time", () => {
    const wrapped = build([row("a", 90, "2021-03-01", "2026-03-02")]);
    wrapped.history = {
      previous: { year: 2025, minutes: 50, watchCount: 1 },
      newGenres: ["Drama"],
    };
    const byId = Object.fromEntries(buildStory(wrapped).map((slide) => [slide.id, slide]));
    expect(byId.intro?.caption).toContain("100% more than 2025.");
    expect(byId.genres?.caption).toContain("new to you: drama.");
    expect(byId.favorite?.soundtrackHref).toBe("https://open.spotify.com/search/a%20soundtrack");
  });

  it("asks which title won before it shows the ranking, with the answer among three", () => {
    const slides = buildStory(
      build(["a", "b", "c", "d"].map((id, n) => row(id, null, "2021-03-01", `2026-03-0${n + 1}`))),
    );
    const slide = slides.find((item) => item.id === "top-titles");
    const { guess, title } = slide ?? {};
    expect(guess?.options).toHaveLength(3);
    expect(title).toBe(`${guess?.options[guess.answer]?.label} took 1.7h`);
  });

  it("reacts to a right pick and a wrong one, and stays quiet on a skip", () => {
    const guess = { question: "?", options: [], answer: 1, show: "face" as const };
    expect(reactionTo(guess, 1)).toBe("you called it.");
    expect(reactionTo(guess, 0)).toBe("not quite.");
    expect(reactionTo(guess, -1)).toBeNull();
    expect(reactionTo(guess, null)).toBeNull();
  });

  it("does not ask when fewer than three rows exist", () => {
    const slides = buildStory(build([row("a", null, "2021-03-01", "2026-03-02")]));
    expect(slides.some((slide) => slide.guess)).toBe(false);
  });

  it("offers the soundtracks of the titles a slide shows", () => {
    const wrapped = build([
      row("a", 95, "1994-05-01", "2026-01-05"),
      row("b", 80, "1994-05-01", "2026-01-06"),
    ]);
    const music = Object.fromEntries(buildStory(wrapped).map((slide) => [slide.id, slide.music]));

    expect(music.favorite).toEqual(["a"]);
    expect(music["top-titles"]?.toSorted()).toEqual(["a", "b"]);
    expect(music.first).toEqual(["a", "b"]);
  });

  it("skips both comparisons for a first year", () => {
    const [intro, , genres] = buildStory(build([row("a", null, "2021-03-01", "2026-03-02")]));
    expect(intro?.caption).not.toContain("than");
    expect(genres?.caption).toBeNull();
  });
});
