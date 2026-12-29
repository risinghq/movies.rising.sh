import { describe, expect, it } from "vite-plus/test";
import { ANY, countValues, filterLibrary, type LibraryFilter } from "./library-filter";

function title(
  id: string,
  mediaType: "movie" | "show",
  releaseDate: string | null,
  runtime: number | null,
) {
  return { status: "completed" as const, media: { id, mediaType, releaseDate, runtime } };
}

const entries = [
  title("alien", "movie", "1979-05-25", 117),
  title("gremlins", "movie", "1984-06-08", 90),
  title("seven samurai", "movie", "1954-04-26", 207),
  title("the kid", "movie", "1921-01-21", 68),
  title("the wire", "show", "2002-06-02", null),
  title("unknown", "movie", null, null),
];
const genres = {
  alien: ["Horror", "Science Fiction"],
  gremlins: ["Horror", "Comedy"],
  "the kid": ["Comedy", "Drama"],
  "the wire": ["Drama"],
};

const everything: LibraryFilter = { status: ANY, type: ANY, genre: ANY, decade: ANY, length: ANY };
const found = (filter: Partial<LibraryFilter>) =>
  filterLibrary(entries, { ...everything, ...filter }, genres).map(({ media }) => media.id);

describe("filterLibrary", () => {
  it.each([
    [{}, entries.map(({ media }) => media.id)],
    [{ genre: "Horror" }, ["alien", "gremlins"]],
    [{ genre: "Horror", decade: "1980s" }, ["gremlins"]],
    [{ length: "short" }, ["the kid"]],
    [{ length: "medium" }, ["alien", "gremlins"]],
    [{ length: "long" }, ["seven samurai"]],
    [{ type: "show", length: "short" }, []],
  ])("%o", (filter, expected) => {
    expect(found(filter)).toEqual(expected);
  });
});

describe("countValues", () => {
  it("counts a facet under the other filters and keeps the value in use", () => {
    const filter = { ...everything, genre: "Horror", decade: "1920s" };

    expect(Object.fromEntries(countValues(entries, filter, genres, "decade").counts)).toEqual({
      "1970s": 1,
      "1980s": 1,
      "1920s": 0,
    });
    expect(Object.fromEntries(countValues(entries, filter, genres, "genre").counts)).toEqual({
      Comedy: 1,
      Drama: 1,
      Horror: 0,
    });
  });
});
