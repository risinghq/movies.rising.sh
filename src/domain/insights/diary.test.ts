import { describe, expect, it } from "vite-plus/test";
import { buildDiary } from "./diary";

const show = {
  mediaId: "glitch",
  mediaType: "show" as const,
  title: "Glitch",
  slug: "glitch",
  posterPath: null,
};
const film = { ...show, mediaId: "dune", mediaType: "movie" as const, title: "Dune", slug: "dune" };

const play = (title: typeof show | typeof film, day: string) => ({
  ...title,
  watchedOn: day,
  watchedAt: Date.parse(`${day}T12:00:00Z`),
});

const summary = (months: ReturnType<typeof buildDiary>) =>
  months.map(({ month, entries }) => [
    month,
    ...entries.map((entry) => `${entry.mediaId} ${entry.lastDay} ${entry.watchCount}`),
  ]);

describe("buildDiary", () => {
  it("joins a show's episodes of one month and starts again in the next", () => {
    const plays = [
      play(show, "2026-11-30"),
      play(show, "2026-12-01"),
      play(film, "2026-12-02"),
      play(show, "2026-12-03"),
    ];

    expect(summary(buildDiary(plays, [], null))).toEqual([
      ["2026-12", "glitch 2026-12-03 2", "dune 2026-12-02 1"],
      ["2026-11", "glitch 2026-11-30 1"],
    ]);
  });

  it("places a finish on the member's own day", () => {
    const finish = { ...show, completedAt: Date.parse("2026-12-01T03:00:00Z") };
    const [month] = buildDiary([], [finish], "America/Lima");

    expect(month.month).toBe("2026-11");
    expect(month.entries[0]).toMatchObject({
      lastDay: "2026-11-30",
      watchCount: 0,
      finished: true,
    });
  });

  it("counts every episode of a title it shows when the diary is full", () => {
    const plays = [play(film, "2026-12-05"), play(show, "2026-12-04"), play(film, "2026-12-03")];

    expect(summary(buildDiary(plays, [], null, 1))).toEqual([["2026-12", "dune 2026-12-05 2"]]);
  });
});
