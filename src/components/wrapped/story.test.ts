import { describe, expect, it } from "vitest";
import { buildWrappedSummary, type WrappedSummary } from "@/domain/insights/wrapped";
import { buildStory, reactionTo } from "./story";

const tell = (wrapped: WrappedSummary) => buildStory(wrapped, "Ana");
const byId = (wrapped: WrappedSummary) =>
  Object.fromEntries(tell(wrapped).map((slide) => [slide.id, slide]));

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
    expect(tell(build([]))).toEqual([]);
  });

  it("leaves out slides with nothing to say", () => {
    const ids = tell(build([row("a", null, "2021-03-01", "2026-03-02")])).map(({ id }) => id);

    expect(ids).toEqual([
      "cover",
      "hours",
      "first",
      "run",
      "genres",
      "rhythm",
      "archetype",
      "recap",
    ]);
  });

  it("puts the name on the cover and the year in one table at the end", () => {
    const { cover, recap } = byId(build([row("a", 95, "1994-05-01", "2026-01-05")]));

    expect(cover?.title).toBe("Ana's year on screen");
    expect(recap?.scene).toMatchObject({
      kind: "recap",
      rows: expect.arrayContaining([
        { label: "on screen", value: "1.7h" },
        { label: "favorite", value: "a" },
        { label: "best day", value: "Mondays" },
      ]),
    });
  });

  it("counts minutes in a short year, and hours past their cheers in a long one", () => {
    const short = build([row("a", null, "2021-03-01", "2026-03-02")]);
    expect(byId(short).hours).toMatchObject({
      title: "minutes on screen",
      scene: { figure: 100, stops: [] },
    });

    const long = { ...short, totalMinutes: 120 * 60 };
    expect(byId(long).hours).toMatchObject({
      title: "hours on screen",
      caption: "that is 5 full days.",
      scene: { figure: 120, stops: [{ at: 10 }, { at: 50 }, { at: 100 }] },
    });
  });

  it("gives a podium to three scored titles, and one film to fewer", () => {
    const scored = ["a", "b", "c"].map((id, n) =>
      row(id, 95 - n * 10, "1994-05-01", `2026-01-0${n + 5}`),
    );
    expect(byId(build(scored)).favorites?.scene).toMatchObject({
      kind: "podium",
      ranks: [{ score: 95 }, { score: 85 }, { score: 75 }],
    });

    expect(byId(build(scored.slice(0, 2))).favorites).toMatchObject({
      title: "a",
      caption: "95 out of 100.",
      scene: { kind: "film" },
    });
  });

  it("names every weekday and month that shares the top", () => {
    const { rhythm } = byId(
      build([row("a", 65, "1994-05-01", "2026-01-05"), row("b", 75, "1999-01-01", "2026-02-03")]),
    );

    expect(rhythm?.title).toBe("Mondays and Tuesdays were for watching");
    expect(rhythm?.caption).toContain("January and February were the busiest months.");
  });

  it("singles nothing out when too many share the top", () => {
    const watches = [15, 35, 55, 75].map((score, n) =>
      row(`film-${n}`, score, "2021-03-01", `2026-0${n + 1}-0${n + 5}`),
    );
    expect(byId(build(watches)).rhythm?.caption).toContain("no month stood out.");
  });

  it("names a rewatcher", () => {
    const plays = [0, 1, 2, 3].map((n) => ({
      ...row("a", null, "2021-03-01", "2026-03-02"),
      id: `w-a-${n}`,
      watchedAt: n * 86_400_000,
    }));
    const { archetype, rewatches } = byId(build(plays));

    expect(archetype?.title).toBe("the rewatcher");
    expect(rewatches).toMatchObject({ title: "a", caption: "3 rewatches." });
  });

  it("calls a movies-only year cinephile and skips the clock for a thin year", () => {
    const { archetype, rhythm } = byId(
      build([
        row("a", null, "2021-03-01", "2026-03-02"),
        row("b", null, "2021-03-01", "2026-03-03"),
      ]),
    );
    expect(archetype?.title).toBe("the cinephile");
    expect(rhythm?.caption).not.toContain("around");
  });

  it("compares with last year and names genres seen for the first time", () => {
    const wrapped = build([row("a", 90, "2021-03-01", "2026-03-02")]);
    wrapped.history = {
      previous: { year: 2025, minutes: 50, watchCount: 1 },
      newGenres: ["Drama"],
    };
    const { hours, genres } = byId(wrapped);

    expect(hours?.caption).toContain("100% more than 2025.");
    expect(genres?.caption).toBe("new this year: drama.");
  });

  it("skips both comparisons for a first year", () => {
    const { hours, genres } = byId(build([row("a", null, "2021-03-01", "2026-03-02")]));

    expect(hours?.caption).not.toContain("than");
    expect(genres?.caption).toBeNull();
  });

  it("asks which title won before it shows the ranking, with the answer among three", () => {
    const watches = ["a", "b", "c", "d"].map((id, n) =>
      row(id, null, "2021-03-01", `2026-03-0${n + 1}`),
    );
    const { guess, title } = byId(build(watches))["top-titles"] ?? {};

    expect(guess?.options).toHaveLength(3);
    expect(title).toBe(guess?.options[guess.answer]?.label);
  });

  it("reacts to a right pick and a wrong one, and stays quiet on a skip", () => {
    const guess = { question: "?", options: [], answer: 1, show: "face" as const };
    expect(reactionTo(guess, 1)).toBe("you called it.");
    expect(reactionTo(guess, 0)).toBe("not quite.");
    expect(reactionTo(guess, -1)).toBeNull();
    expect(reactionTo(guess, null)).toBeNull();
  });

  it("does not ask when fewer than three rows exist", () => {
    const slides = tell(build([row("a", null, "2021-03-01", "2026-03-02")]));
    expect(slides.some((slide) => slide.guess)).toBe(false);
  });

  it("names a director only when the year holds more than one of their titles", () => {
    const director = (name: string, titleCount: number) => ({
      personId: name,
      name,
      slug: name,
      subtitle: null,
      watchCount: titleCount,
      profilePath: null,
      titleCount,
      minutes: 100,
      titles: [],
    });
    const wrapped = build([row("a", null, "2021-03-01", "2026-03-02")]);

    wrapped.topDirectors = [director("one show", 1)];
    expect(byId(wrapped).directors).toBeUndefined();

    wrapped.topDirectors = [director("one show", 1), director("two films", 2)];
    expect(byId(wrapped).directors?.title).toBe("two films");
  });

  it("offers the soundtracks of the titles a slide shows", () => {
    const slides = byId(
      build([row("a", 95, "1994-05-01", "2026-01-05"), row("b", 80, "1994-05-01", "2026-01-06")]),
    );
    expect(slides.favorites?.music).toEqual(["a"]);
    expect(slides["top-titles"]?.music?.toSorted()).toEqual(["a", "b"]);
    expect(slides.first?.music).toEqual(["a"]);
  });
});
