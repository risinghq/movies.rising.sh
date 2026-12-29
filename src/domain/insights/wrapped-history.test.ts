import { describe, expect, it } from "vite-plus/test";
import { newGenresOf } from "./wrapped-history";

describe("newGenresOf", () => {
  it("keeps only genres absent from earlier watches, in the given order", () => {
    const yearGenres = ["Comedy", "Horror", "Drama", "Western"];
    expect(newGenresOf(yearGenres, ["Drama", "Comedy"])).toEqual(["Horror", "Western"]);
  });

  it("reports nothing when there is no earlier history", () => {
    expect(newGenresOf(["Drama"], [])).toEqual([]);
  });
});
