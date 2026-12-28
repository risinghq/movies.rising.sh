import { describe, expect, it } from "vite-plus/test";
import { buildWrappedSummary, wrappedYearWindow } from "./wrapped";

describe("wrappedYearWindow", () => {
  it("is a half-open local-day range for the year", () => {
    expect(wrappedYearWindow(2025)).toEqual({ since: "2025-01-01", until: "2026-01-01" });
  });
});

describe("buildWrappedSummary favorites", () => {
  const play = (mediaId: string, score100: number | null, day: number) => ({
    id: `${mediaId}-${day}`,
    mediaId,
    mediaType: "movie" as const,
    title: mediaId,
    slug: mediaId,
    posterPath: null,
    backdropPath: null,
    releaseDate: null,
    runtime: 100,
    score100,
    watchedAt: 0,
    watchedOn: `2026-01-0${day}`,
    utcOffsetMinutes: 0,
    seasonNumber: null,
    episodeNumber: null,
    importId: null,
    voteAverage: null,
    voteCount: null,
  });

  it("keeps a disliked title in most-time but out of favorites", () => {
    const wrapped = buildWrappedSummary(
      {
        watchRows: [
          play("disliked", 30, 1),
          play("disliked", 30, 2),
          play("disliked", 30, 3),
          play("loved", 90, 4),
          play("liked", 75, 5),
          play("unrated", null, 6),
        ],
        episodeRows: [],
        genresByMedia: new Map(),
        castRows: [],
        crewRows: [],
      },
      2026,
    );

    expect(wrapped.topTitles[0]?.title).toBe("disliked");
    expect(wrapped.favorites.map((title) => title.title)).toEqual(["loved", "liked", "unrated"]);
  });

  it("writes the year in the posters of its favorites, a disliked title last", () => {
    const withPoster = (...input: Parameters<typeof play>) => ({
      ...play(...input),
      posterPath: `/${input[0]}.jpg`,
    });
    const wrapped = buildWrappedSummary(
      {
        watchRows: [
          withPoster("disliked", 30, 1),
          withPoster("once", 90, 2),
          withPoster("unrated", null, 3),
          withPoster("twice", 90, 4),
          withPoster("twice", 90, 5),
        ],
        episodeRows: [],
        genresByMedia: new Map(),
        castRows: [],
        crewRows: [],
      },
      2026,
    );

    expect(wrapped.favorites.map(({ title }) => title)).toEqual(["twice", "once", "unrated"]);
    expect(wrapped.posters).toEqual(["/twice.jpg", "/once.jpg", "/unrated.jpg", "/disliked.jpg"]);
  });
});

describe("buildWrappedSummary shape", () => {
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
  const summary = buildWrappedSummary(
    {
      watchRows: [
        row("a", 85, "1994-05-01", "2026-01-05"),
        row("b", 100, "1999-01-01", "2026-01-12"),
        row("c", 90, "2021-03-01", "2026-03-02"),
        row("d", null, "2022-03-01", "2026-03-03"),
      ],
      episodeRows: [],
      genresByMedia: new Map([
        ["a", ["Drama"]],
        ["b", ["Drama"]],
        ["c", ["Comedy"]],
      ]),
      castRows: [],
      crewRows: [],
    },
    2026,
  );

  it("counts titles by score bucket and keeps unrated apart", () => {
    const counts = summary.shape.scores.map((bucket) => bucket.count);
    expect(counts).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 2, 1]);
    expect(summary.shape.unrated).toBe(1);
  });

  it("buckets titles by release decade", () => {
    const decades = Object.fromEntries(summary.shape.decades.map((b) => [b.label, b.count]));
    expect(decades).toEqual({ "1990s": 2, "2020s": 2 });
  });

  it("counts watch days by weekday and month", () => {
    const weekdays = Object.fromEntries(summary.shape.weekdays.map((b) => [b.label, b.count]));
    expect(weekdays.mon).toBe(3);
    expect(weekdays.tue).toBe(1);
    expect(summary.shape.months[0]?.count).toBe(2);
    expect(summary.shape.months[2]?.count).toBe(2);
  });

  it("gives each genre its title count and mean score", () => {
    const drama = summary.topGenres.find((genre) => genre.name === "Drama");
    expect(drama?.titleCount).toBe(2);
    expect(drama?.meanScore).toBeCloseTo(92.5);
  });
});

describe("buildWrappedSummary people limit", () => {
  const input = (personLimit?: number) => ({
    watchRows: [
      {
        id: "p1",
        importId: null,
        voteAverage: null,
        voteCount: null,
        mediaId: "film",
        mediaType: "movie" as const,
        title: "Film",
        slug: "film",
        posterPath: null,
        backdropPath: null,
        releaseDate: null,
        runtime: 100,
        score100: null,
        watchedAt: 0,
        watchedOn: "2026-01-01",
        utcOffsetMinutes: 0,
        seasonNumber: null,
        episodeNumber: null,
      },
    ],
    episodeRows: [],
    genresByMedia: new Map(),
    castRows: Array.from({ length: 5 }, (_, i) => ({
      id: `c${i}`,
      mediaId: "film",
      personId: `actor-${i}`,
      name: `Actor ${i}`,
      slug: `actor-${i}`,
      profilePath: null,
      character: null,
      billingOrder: i,
      episodeCount: null,
    })),
    crewRows: [],
    personLimit,
  });

  it("lists five people by default and as many as asked", () => {
    expect(buildWrappedSummary(input(), 2026).topActors).toHaveLength(5);
    expect(buildWrappedSummary(input(2), 2026).topActors).toHaveLength(2);
  });

  it("names the titles a person appeared in", () => {
    const [actor] = buildWrappedSummary(input(), 2026).topActors;
    expect(actor?.titles.map(({ title }) => title)).toEqual(["Film"]);
  });
});

describe("buildWrappedSummary", () => {
  it("aggregates minutes, formats, people, and genres from watch activity", () => {
    const wrapped = buildWrappedSummary(
      {
        watchRows: [
          {
            id: "e1",
            importId: null,
            voteAverage: null,
            voteCount: null,
            mediaId: "movie-a",
            mediaType: "movie",
            title: "Movie A",
            slug: "movie-a",
            posterPath: "/movie-a.jpg",
            backdropPath: null,
            releaseDate: "2024-01-01",
            runtime: 120,
            score100: 95,
            watchedAt: 0,
            watchedOn: "2026-01-02",
            utcOffsetMinutes: 0,
            seasonNumber: null,
            episodeNumber: null,
          },
          {
            id: "e2",
            importId: null,
            voteAverage: null,
            voteCount: null,
            mediaId: "movie-a",
            mediaType: "movie",
            title: "Movie A",
            slug: "movie-a",
            posterPath: "/movie-a.jpg",
            backdropPath: null,
            releaseDate: "2024-01-01",
            runtime: 120,
            score100: 95,
            watchedAt: 0,
            watchedOn: "2026-01-03",
            utcOffsetMinutes: 0,
            seasonNumber: null,
            episodeNumber: null,
          },
          {
            id: "e3",
            importId: null,
            voteAverage: null,
            voteCount: null,
            mediaId: "show-b",
            mediaType: "show",
            title: "Show B",
            slug: "show-b",
            posterPath: "/show-b.jpg",
            backdropPath: null,
            releaseDate: "2025-02-02",
            runtime: null,
            score100: 88,
            watchedAt: 0,
            watchedOn: "2026-01-03",
            utcOffsetMinutes: 0,
            seasonNumber: 1,
            episodeNumber: 1,
          },
          {
            id: "e4",
            importId: null,
            voteAverage: null,
            voteCount: null,
            mediaId: "show-b",
            mediaType: "show",
            title: "Show B",
            slug: "show-b",
            posterPath: "/show-b.jpg",
            backdropPath: null,
            releaseDate: "2025-02-02",
            runtime: null,
            score100: 88,
            watchedAt: 0,
            watchedOn: "2026-01-04",
            utcOffsetMinutes: 0,
            seasonNumber: 1,
            episodeNumber: 2,
          },
          {
            id: "e5",
            importId: null,
            voteAverage: null,
            voteCount: null,
            mediaId: "movie-c",
            mediaType: "movie",
            title: "Movie C",
            slug: "movie-c",
            posterPath: "/movie-c.jpg",
            backdropPath: null,
            releaseDate: "2020-03-03",
            runtime: 90,
            score100: 70,
            watchedAt: 0,
            watchedOn: "2026-01-04",
            utcOffsetMinutes: 0,
            seasonNumber: null,
            episodeNumber: null,
          },
        ],
        episodeRows: [
          { mediaId: "show-b", seasonNumber: 1, episodeNumber: 1, runtime: 50 },
          { mediaId: "show-b", seasonNumber: 1, episodeNumber: 2, runtime: 45 },
        ],
        genresByMedia: new Map([
          ["movie-a", ["Drama", "Thriller"]],
          ["show-b", ["Drama", "Sci-Fi"]],
          ["movie-c", ["Comedy"]],
        ]),
        castRows: [
          {
            id: "c1",
            mediaId: "movie-a",
            personId: "actor-1",
            name: "Actor One",
            slug: "actor-one",
            profilePath: "/actor-1.jpg",
            character: "Lead",
            billingOrder: 1,
            episodeCount: null,
          },
          {
            id: "c2",
            mediaId: "movie-a",
            personId: "actor-2",
            name: "Actor Two",
            slug: "actor-two",
            profilePath: "/actor-2.jpg",
            character: "Support",
            billingOrder: 2,
            episodeCount: null,
          },
          {
            id: "c3",
            mediaId: "show-b",
            personId: "actor-1",
            name: "Actor One",
            slug: "actor-one",
            profilePath: "/actor-1.jpg",
            character: "Guest",
            billingOrder: 2,
            episodeCount: 2,
          },
          {
            id: "c4",
            mediaId: "show-b",
            personId: "actor-3",
            name: "Actor Three",
            slug: "actor-three",
            profilePath: "/actor-3.jpg",
            character: "Lead",
            billingOrder: 1,
            episodeCount: 2,
          },
        ],
        crewRows: [
          {
            id: "w1",
            mediaId: "movie-a",
            personId: "director-1",
            name: "Director One",
            slug: "director-one",
            profilePath: "/director-1.jpg",
            department: "Directing",
            job: "Director",
            episodeCount: null,
          },
          {
            id: "w2",
            mediaId: "movie-a",
            personId: "writer-1",
            name: "Writer One",
            slug: "writer-one",
            profilePath: "/writer-1.jpg",
            department: "Writing",
            job: "Writer",
            episodeCount: null,
          },
          {
            id: "w3",
            mediaId: "show-b",
            personId: "creator-1",
            name: "Creator One",
            slug: "creator-one",
            profilePath: "/creator-1.jpg",
            department: "Writing",
            job: "Creator",
            episodeCount: 2,
          },
          {
            id: "w4",
            mediaId: "show-b",
            personId: "composer-1",
            name: "Composer One",
            slug: "composer-one",
            profilePath: "/composer-1.jpg",
            department: "Sound",
            job: "Original Music Composer",
            episodeCount: 2,
          },
        ],
      },
      2026,
    );

    expect(wrapped.totalMinutes).toBe(425);
    expect(wrapped.totalWatchCount).toBe(5);
    expect(wrapped.watchDays).toBe(3);
    expect(wrapped.longestStreak).toBe(3);
    expect(wrapped.busiestDay).toEqual({ date: "2026-01-03", minutes: 170, watchCount: 2 });

    expect(wrapped.formatBreakdown).toEqual([
      expect.objectContaining({ mediaType: "movie", minutes: 330, watchCount: 3 }),
      expect.objectContaining({ mediaType: "show", minutes: 95, watchCount: 2 }),
    ]);
    expect(wrapped.formatBreakdown[0]?.share).toBeCloseTo(330 / 425);
    expect(wrapped.formatBreakdown[1]?.share).toBeCloseTo(95 / 425);

    expect(wrapped.topTitles.map((title) => title.title)).toEqual(["Movie A", "Show B", "Movie C"]);
    expect(wrapped.topTitles[0]).toEqual(
      expect.objectContaining({ minutes: 240, watchCount: 2, score100: 95 }),
    );

    expect(wrapped.topGenres.map((genre) => genre.name)).toEqual([
      "Drama",
      "Thriller",
      "Comedy",
      "Sci-Fi",
    ]);
    expect(wrapped.topGenres[0]).toEqual(
      expect.objectContaining({ minutes: 167.5, watchCount: 4 }),
    );

    expect(wrapped.topActors[0]).toEqual(
      expect.objectContaining({
        name: "Actor One",
        minutes: 167.5,
        watchCount: 4,
        titleCount: 2,
      }),
    );

    expect(wrapped.topDirectors[0]).toEqual(
      expect.objectContaining({
        name: "Director One",
        minutes: 240,
        subtitle: "director",
      }),
    );
    expect(wrapped.topCrew[0]).toEqual(
      expect.objectContaining({
        name: "Writer One",
        minutes: 240,
        subtitle: "writer",
      }),
    );
  });

  it("returns an empty wrapped state without watch activity", () => {
    const wrapped = buildWrappedSummary(
      {
        watchRows: [],
        episodeRows: [],
        genresByMedia: new Map(),
        castRows: [],
        crewRows: [],
      },
      2026,
    );

    expect(wrapped.totalMinutes).toBe(0);
    expect(wrapped.totalWatchCount).toBe(0);
    expect(wrapped.topTitles).toEqual([]);
    expect(wrapped.busiestDay).toBeNull();
  });
});
