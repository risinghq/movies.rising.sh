import { describe, expect, it } from "vite-plus/test";
import { buildWrappedSummary, type WrappedSummary } from "@/domain/insights/wrapped";
import { buildStory, reactionTo } from "./story";

const NOON = 12 * 3_600_000;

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
  watchedAt: NOON,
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
      genresByMedia: new Map([
        ["a", ["Drama"]],
        ["b", ["Drama", "Comedy"]],
      ]),
      castRows: [],
      crewRows: [],
    },
    2026,
  );

describe("buildStory", () => {
  it("tells nothing for a year without watches", () => {
    expect(tell(build([]))).toEqual([]);
  });

  it("claims no pattern from a single watch", () => {
    const wrapped = build([row("a", null, "2021-03-01", "2026-03-02")]);
    const slides = byId(wrapped);

    expect(Object.keys(slides)).toEqual(["cover", "hours", "first", "recap"]);
    expect(slides.recap?.scene).toMatchObject({
      rows: [
        { label: "on screen", value: "1.7h" },
        { label: "watched", value: "1 time" },
      ],
    });
  });

  it("calls a day long only when it held more than one sitting", () => {
    const watches = [
      row("a", null, "2021-03-01", "2026-03-02"),
      row("b", null, "2021-03-01", "2026-03-03"),
    ];
    expect(byId(build(watches)).run).toBeUndefined();

    const withLongDay = [...watches, row("c", null, "2021-03-01", "2026-03-03")];
    expect(byId(build(withLongDay)).run?.lead).toBe("Mar 3 was a long day.");
  });

  it("names a genre only when it leads over more than one title", () => {
    const [drama, comedyDrama] = [
      row("a", null, "2021-03-01", "2026-03-02"),
      row("b", null, "2021-03-01", "2026-03-03"),
    ];
    expect(byId(build([comedyDrama])).genres).toBeUndefined();
    expect(byId(build([drama, comedyDrama])).genres?.scene).toMatchObject({
      words: [{ label: "drama" }, { label: "comedy" }],
    });
  });

  it("puts the name on the cover and the year in one table at the end", () => {
    const { cover, recap } = byId(
      build([row("a", 95, "1994-05-01", "2026-01-05"), row("b", 80, "1994-05-01", "2026-01-12")]),
    );

    expect(cover?.title).toBe("Ana's year on screen");
    expect(recap?.scene).toMatchObject({
      kind: "recap",
      rows: expect.arrayContaining([
        { label: "on screen", value: "3.3h" },
        { label: "favorite", value: "a" },
        { label: "genre", value: "drama" },
        { label: "mostly on", value: "Mondays" },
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
    const dates = ["2026-01-05", "2026-01-12", "2026-02-03", "2026-02-10"];
    const { rhythm } = byId(
      build(dates.map((date, n) => row(`film-${n}`, 65, "1994-05-01", date))),
    );

    expect(rhythm?.title).toBe("Mondays and Tuesdays were for watching");
    expect(rhythm?.caption).toContain("January and February were the busiest months.");
  });

  it("singles nothing out when too many share the top", () => {
    const mondays = [
      "2026-01-05",
      "2026-01-12",
      "2026-02-02",
      "2026-02-09",
      "2026-03-02",
      "2026-03-09",
      "2026-04-06",
      "2026-04-13",
    ];
    const watches = mondays.map((date, n) => row(`film-${n}`, null, "2021-03-01", date));
    expect(byId(build(watches)).rhythm?.caption).toBe("no month stood out.");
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

  it("calls a movies-only year cinephile once it holds enough watches", () => {
    const films = Array.from({ length: 10 }, (_, n) =>
      row(`film-${n}`, null, "2021-03-01", `2026-03-${n + 10}`),
    );
    expect(byId(build(films)).archetype?.title).toBe("the cinephile");
    expect(byId(build(films.slice(0, 9))).archetype).toBeUndefined();
  });

  it("compares with last year and names genres seen for the first time", () => {
    const wrapped = build([
      row("a", 90, "2021-03-01", "2026-03-02"),
      row("b", 90, "2021-03-01", "2026-03-03"),
    ]);
    wrapped.history = {
      previous: { year: 2025, minutes: 50, watchCount: 1 },
      newGenres: ["Drama"],
    };
    const { hours, genres } = byId(wrapped);

    expect(hours?.caption).toContain("300% more than 2025.");
    expect(genres?.caption).toBe("new this year: drama.");
  });

  it("skips both comparisons for a first year", () => {
    const { hours, genres } = byId(
      build([
        row("a", null, "2021-03-01", "2026-03-02"),
        row("b", null, "2021-03-01", "2026-03-03"),
      ]),
    );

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
