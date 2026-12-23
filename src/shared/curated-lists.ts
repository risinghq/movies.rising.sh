export type CuratedTitle = {
  tmdbId: number;
  title: string;
  releaseDate: string;
  posterPath: string;
  /** What the recommender said about the title, word for word. */
  quote?: string;
};

export type CuratedList = {
  slug: string;
  name: string;
  description: string;
  /** Who recommended the titles, and the post that did. */
  source: { name: string; url: string };
  /** In the order the source gives them. */
  titles: CuratedTitle[];
};

export const CURATED_LISTS: readonly CuratedList[] = [
  {
    slug: "son-suk-ku-four-favorites",
    name: "Son Suk-ku's four favorites",
    description:
      "Four films the actor loves, from one replayed for a month to a first trip to the cinema.",
    source: { name: "@_sonsukku_", url: "https://www.instagram.com/p/DF-qIF5v3yQ/" },
    titles: [
      {
        tmdbId: 111,
        title: "Scarface",
        releaseDate: "1983-12-09",
        posterPath: "/iQ5ztdjvteGeboxtmRdXEChJOHh.jpg",
        quote:
          "I've seen it so many times. I watched it three or four times a day in a row for about a month.",
      },
      {
        tmdbId: 238,
        title: "The Godfather",
        releaseDate: "1972-03-14",
        posterPath: "/3bhkrj58Vtu7enYsRolD1fZdja1.jpg",
      },
      {
        tmdbId: 95482,
        title: "Green Fish",
        releaseDate: "1997-02-07",
        posterPath: "/td3XJKc0fpvdkDQIGgXJEPsEj8r.jpg",
        quote: "I want to throw one Korean film in there, too.",
      },
      {
        tmdbId: 329,
        title: "Jurassic Park",
        releaseDate: "1993-06-11",
        posterPath: "/oU7Oq2kFAAlGqbU4VoAE36g4hoI.jpg",
        quote:
          "I think that's the first film I ever saw in a theater, for the first time in my life, ever.",
      },
    ],
  },
  {
    slug: "impossible-plot-twists",
    name: "Plot twists you can't guess",
    description: "Ten films with endings that are hard to see coming, counted down to the best.",
    source: { name: "@nicohabladecine", url: "https://www.instagram.com/p/DAV0FLcJ7hB/" },
    titles: [
      {
        tmdbId: 670,
        title: "Oldboy",
        releaseDate: "2003-11-21",
        posterPath: "/pWDtjs568ZfOTMbURQBYuT4Qxka.jpg",
      },
      {
        tmdbId: 629,
        title: "The Usual Suspects",
        releaseDate: "1995-07-19",
        posterPath: "/99X2SgyFunJFXGAYnDv3sb9pnUD.jpg",
      },
      {
        tmdbId: 22970,
        title: "The Cabin in the Woods",
        releaseDate: "2012-04-12",
        posterPath: "/zZZe5wn0udlhMtdlDjN4NB72R6e.jpg",
      },
      {
        tmdbId: 2649,
        title: "The Game",
        releaseDate: "1997-09-12",
        posterPath: "/4UOa079915QjiTA2u5hT2yKVgUu.jpg",
      },
      {
        tmdbId: 206487,
        title: "Predestination",
        releaseDate: "2014-08-28",
        posterPath: "/38Xr1JnV1ZcLQ55zmdSp6n475cZ.jpg",
      },
      {
        tmdbId: 290098,
        title: "The Handmaiden",
        releaseDate: "2016-06-01",
        posterPath: "/dLlH4aNHdnmf62umnInL8xPlPzw.jpg",
      },
      {
        tmdbId: 1592,
        title: "Primal Fear",
        releaseDate: "1996-04-03",
        posterPath: "/qJf2TzE8nRTFbFMPJNW6c8mI0KU.jpg",
      },
      {
        tmdbId: 424781,
        title: "Sorry to Bother You",
        releaseDate: "2018-07-06",
        posterPath: "/peTl1V04E9ppvhgvNmSX0r2ALqO.jpg",
      },
      {
        tmdbId: 11324,
        title: "Shutter Island",
        releaseDate: "2010-02-14",
        posterPath: "/nrmXQ0zcZUL8jFLrakWc90IR8z9.jpg",
      },
      {
        tmdbId: 1124,
        title: "The Prestige",
        releaseDate: "2006-10-19",
        posterPath: "/Ag2B2KHKQPukjH7WutmgnnSNurZ.jpg",
      },
    ],
  },
  {
    slug: "anime-films-more-people-should-see",
    name: "Anime films more people should see",
    description: "Sixteen anime films that deserve a bigger audience.",
    source: { name: "@desiiotaku", url: "https://www.instagram.com/p/DFShX7yTDxV/" },
    titles: [
      {
        tmdbId: 13754,
        title: "Tekkonkinkreet",
        releaseDate: "2006-12-23",
        posterPath: "/e2x1YDuZPpQiaQS25Ego7xMZYOI.jpg",
      },
      {
        tmdbId: 15916,
        title: "Angel's Egg",
        releaseDate: "1985-12-22",
        posterPath: "/dcEUGvckbePFzPKhGXnS9T3kZMG.jpg",
      },
      {
        tmdbId: 579741,
        title: "Words Bubble Up Like Soda Pop",
        releaseDate: "2021-07-22",
        posterPath: "/ooISQS2rzVqgkt2aq5HNoz8n2sa.jpg",
      },
      {
        tmdbId: 508422,
        title: "Penguin Highway",
        releaseDate: "2018-08-17",
        posterPath: "/wMJJk4kkXfqwP5W7wYHWvDXhTlw.jpg",
      },
      {
        tmdbId: 823,
        title: "Jin-Roh: The Wolf Brigade",
        releaseDate: "1999-11-17",
        posterPath: "/63EMBxmcafkc4cWuUWQh2Ttd2jh.jpg",
      },
      {
        tmdbId: 585077,
        title: "Children of the Sea",
        releaseDate: "2019-06-07",
        posterPath: "/9Fch8X5C5yW2srPVBiq6LNRvwd.jpg",
      },
      {
        tmdbId: 604605,
        title: "Hello World",
        releaseDate: "2019-09-20",
        posterPath: "/vmizP4G4EWsxNf6PLOvGNaFJ89Y.jpg",
      },
      {
        tmdbId: 71883,
        title: "Redline",
        releaseDate: "2009-08-14",
        posterPath: "/yUkH0y9OsY7J08Dvfzi1P0di559.jpg",
      },
      {
        tmdbId: 42994,
        title: "Memories",
        releaseDate: "1995-12-23",
        posterPath: "/e0HIBRiKS5dWmXkxWvEh6JQZcc2.jpg",
      },
      {
        tmdbId: 33320,
        title: "Millennium Actress",
        releaseDate: "2002-09-14",
        posterPath: "/p44UXOFBCY5xbpCKEsWpi4filCD.jpg",
      },
      {
        tmdbId: 652837,
        title: "Josee, the Tiger and the Fish",
        releaseDate: "2020-12-25",
        posterPath: "/z1D8xi9x4uEhyFruo7uEHXUMD4K.jpg",
      },
      {
        tmdbId: 64246,
        title: "Colorful",
        releaseDate: "2010-08-21",
        posterPath: "/aSM1ki4WSEgvPYMZ9K28aylImFF.jpg",
      },
      {
        tmdbId: 476292,
        title: "Maquia: When the Promised Flower Blooms",
        releaseDate: "2018-02-24",
        posterPath: "/hL3NqRE2ccR4Y2sYSJTrmalRjrz.jpg",
      },
      {
        tmdbId: 28874,
        title: "Summer Wars",
        releaseDate: "2009-08-01",
        posterPath: "/fIFzH5mZOeh9G3UqDd6WdaN72UV.jpg",
      },
      {
        tmdbId: 13398,
        title: "Tokyo Godfathers",
        releaseDate: "2003-12-05",
        posterPath: "/sPC66btzQlzuRdPKiSDYZ5Hvxgc.jpg",
      },
      {
        tmdbId: 378108,
        title: "In This Corner of the World",
        releaseDate: "2016-11-12",
        posterPath: "/9Z4H4M2F8OQTB04YC1Opds8MFBb.jpg",
      },
    ],
  },
];

export function findCuratedList(slug: string): CuratedList | null {
  return CURATED_LISTS.find((list) => list.slug === slug) ?? null;
}
