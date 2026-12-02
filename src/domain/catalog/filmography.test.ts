import { describe, expect, it } from "vite-plus/test";
import type { FilmographyView } from "@/shared/types/metadata";
import {
  filterFilmography,
  genreTally,
  signatureGenres,
  type FilmographySectionView,
} from "./filmography";

function title(slug: string, genres: string[], extra: Partial<FilmographyView> = {}) {
  return {
    key: slug,
    title: slug,
    subtitle: null,
    year: null,
    posterPath: null,
    slug,
    mediaType: "movie",
    genres,
    seen: false,
    ...extra,
  } satisfies FilmographyView;
}

const acting = [
  title("heist", ["Action", "Crime"], { seen: true }),
  title("chase", ["Action"]),
  title("letters", ["Romance", "Drama"], { mediaType: "show" }),
  title("rain", ["Drama"]),
  title("ghost", ["Horror"]),
];
const directing = [title("heist", ["Action", "Crime"])];
const sections: FilmographySectionView[] = [
  { department: "Acting", items: acting },
  { department: "Directing", items: directing },
];

describe("genreTally", () => {
  it("counts a title once across departments, most frequent first", () => {
    expect(genreTally(sections)).toEqual([
      { genre: "Action", count: 2 },
      { genre: "Drama", count: 2 },
      { genre: "Crime", count: 1 },
      { genre: "Horror", count: 1 },
      { genre: "Romance", count: 1 },
    ]);
  });
});

describe("signatureGenres", () => {
  it("keeps at most three genres that each cover a fifth of the main department", () => {
    expect(signatureGenres(sections)).toEqual(["Action", "Drama", "Crime"]);

    const comedies = Array.from({ length: 10 }, (_, i) => title(`comedy-${i}`, ["Comedy"]));
    const actor = [...sections, { department: "Writing", items: comedies }];
    expect(signatureGenres(actor)).toEqual(["Action", "Drama", "Crime"]);
    expect(signatureGenres([{ department: "Writing", items: comedies }, ...sections])).toEqual([
      "Comedy",
    ]);
    expect(signatureGenres([])).toEqual([]);
  });
});

describe("filterFilmography", () => {
  it("combines genre, type and seen, and drops emptied departments", () => {
    expect(filterFilmography(sections, { seen: "all", type: "movie", genre: "Action" })).toEqual([
      { department: "Acting", items: [acting[0], acting[1]] },
      { department: "Directing", items: directing },
    ]);
    expect(filterFilmography(sections, { seen: "seen", type: "all", genre: "" })).toEqual([
      { department: "Acting", items: [acting[0]] },
    ]);
    expect(filterFilmography(sections, { seen: "all", type: "show", genre: "Horror" })).toEqual([]);
  });
});
