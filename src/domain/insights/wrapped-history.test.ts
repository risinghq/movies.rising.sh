import { describe, expect, it } from "vitest";
import { newGenresOf } from "./wrapped-history";

describe("newGenresOf", () => {
  const genresOf = new Map([
    ["old", ["Drama", "Comedy"]],
    ["other", ["Horror"]],
  ]);

  it("keeps only genres absent from earlier watches, in the given order", () => {
    const priorRows = [{ mediaId: "old" }, { mediaId: "old" }];
    expect(newGenresOf(["Comedy", "Horror", "Drama", "Western"], priorRows, genresOf)).toEqual([
      "Horror",
      "Western",
    ]);
  });

  it("reports nothing when there is no earlier history", () => {
    expect(newGenresOf(["Drama"], [], genresOf)).toEqual([]);
  });
});
