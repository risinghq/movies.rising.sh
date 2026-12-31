import { sql } from "drizzle-orm";
import { db } from "void/db";
import { beforeEach, describe, expect, it } from "vite-plus/test";
import type { Talk, VoiceSource } from "../../scripts/voice-file";
import { voiceStatements } from "../../scripts/voice-sql";
import { listMediaNeedingDetails } from "@/domain/catalog/media";
import {
  findPost,
  findVoice,
  findVoiceOfPerson,
  listTalk,
  type Voice,
} from "@/domain/voices/voices";
import { bestKnownGuests } from "@/domain/voices/people";
import type { PostFilter } from "@/shared/voices";
import { resetDb } from "@/test/d1";
import { addEntry, addMedia, addUser, addWatch } from "@/test/fixtures";
import { loadFilmTalk } from "./film-talk";
import { loadOpinions, type Opinion } from "./opinions";
import { loadPickTiles } from "./pick-tiles";
import { loadShowTiles } from "./show-tiles";
import { loadPersonVoice, loadPostPage, loadVoicePage, POSTS_PER_PAGE } from "./voice-page";

const movieKey = (tmdbId: number) => `movie:${tmdbId}`;

/** One post for each list of TMDB ids, titled "post 1", "post 2" and so on. */
function voiceFile(slug: string, posts: number[][]): VoiceSource {
  return {
    slug,
    name: slug,
    kind: "show",
    about: "about",
    url: "https://example.test",
    language: "en",
    titles: Object.fromEntries(
      posts
        .flat()
        .map((id) => [
          movieKey(id),
          { title: `Film ${id}`, releaseDate: "2000-01-01", posterPath: `/${id}.jpg` },
        ]),
    ),
    posts: posts.map((ids, index) => ({
      title: `post ${index + 1}`,
      url: `https://example.test/${index + 1}`,
      mentions: ids.map((id) => ({ title: movieKey(id), quote: "it's great" })),
    })),
    postPages: false,
    hosts: [],
    guests: [],
    made: [],
    talks: new Map(),
  };
}

/** A show whose posts name Sam, who hosts it, and guests. The newest post is first. */
function guestShow(): VoiceSource {
  const show = voiceFile("show", [[1], [2], [3]]);
  const lineups = ["Sam and guest Ed Lee", "Sam and guest Sam Neill", "Zoë Bell and Edward Lee"];
  return {
    ...show,
    hosts: [
      { slug: "sam", name: "Sam Gorski", aliases: ["Sam"], face: "/sam.jpg", personTmdbId: 1 },
    ],
    guests: [
      { name: "Zoë Bell", aliases: [], knownFor: "stunts", face: null, personTmdbId: 2 },
      {
        name: "Edward Lee",
        aliases: ["Ed Lee"],
        knownFor: "food",
        face: "/ed.jpg",
        personTmdbId: 3,
      },
    ],
    posts: show.posts.map((post, index) => ({ ...post, featuring: lineups[index] })),
  };
}

/** A show with one post about films 1 and 2, where Ana and Leo talk. */
function talkShow(): VoiceSource {
  const show = voiceFile("show", [[1, 2]]);
  const [post] = show.posts;
  const talk: Talk = {
    durationSeconds: 1000,
    hosts: ["ana"],
    quotes: [
      {
        title: movieKey(1),
        clip: "late",
        startsAtSeconds: 300,
        loudness: "59",
        lines: [
          { host: "leo", main: false, text: "and this one?", starts: [0, 0.2, 0.4] },
          { host: "ana", main: true, text: "plays first", starts: [1, 1.5] },
          { host: null, main: false, text: "right", starts: [2] },
        ],
      },
      {
        title: movieKey(1),
        clip: "early",
        startsAtSeconds: 150,
        loudness: "5",
        lines: [{ host: "leo", main: true, text: "plays second", starts: [0, 0.5] }],
      },
      {
        title: movieKey(2),
        clip: "other",
        startsAtSeconds: 700,
        loudness: "5",
        lines: [{ host: "ana", main: true, text: "another film", starts: [0, 0.5] }],
      },
    ],
  };
  return {
    ...show,
    postPages: true,
    hosts: [
      { slug: "ana", name: "Ana", aliases: [], face: "ana.jpg", personTmdbId: 7 },
      { slug: "leo", name: "Leo", aliases: [], face: "leo.jpg", personTmdbId: 8 },
    ],
    posts: [
      {
        ...post,
        mentions: [
          { title: movieKey(1), startsAtSeconds: 100 },
          { title: movieKey(2), startsAtSeconds: 600 },
        ],
      },
    ],
    talks: new Map([["post-1", talk]]),
  };
}

async function load(file: VoiceSource): Promise<Voice> {
  for (const statement of voiceStatements(file, 1)) await db.run(sql.raw(statement));
  const voice = await findVoice(file.slug);
  if (!voice) throw new Error(`${file.slug} was not loaded`);
  return voice;
}

async function pageFor(voice: Voice, filter: PostFilter, userId: string | null = "u1") {
  const page = await loadVoicePage(voice, { userId, filter, page: 1 });
  return { ...page, titles: page.posts.map((post) => post.title) };
}

beforeEach(async () => {
  await resetDb();
  await addUser({ id: "u1" });
});

describe("loading a voice", () => {
  it("keeps the catalogue's own row and fills in what it lacks", async () => {
    await addMedia({ tmdbId: 1, title: "Catalogue title" });

    const [post] = (await pageFor(await load(voiceFile("show", [[1]])), "all")).posts;

    expect(post.titles[0]).toMatchObject({
      title: "Catalogue title",
      posterPath: "/1.jpg",
      quote: "It's great",
    });
  });

  it("asks for the details of the titles its hosts talk about, and of no other", async () => {
    await load(talkShow());
    await load(voiceFile("no-talk", [[3]]));

    const due = await listMediaNeedingDetails(1000, 10);

    expect(new Set(due.map((media) => media.tmdbId))).toEqual(new Set([1, 2]));
  });

  it("replaces the voice's earlier posts", async () => {
    await load(voiceFile("show", [[1], [2], [3]]));
    const voice = await load(voiceFile("show", [[2, 3]]));

    expect(voice).toMatchObject({ postCount: 1, titleCount: 2 });
    expect((await pageFor(voice, "all")).posts.map((post) => post.titles.length)).toEqual([2]);
    expect(await listTalk("tmdb:movie:1")).toEqual([]);
  });
});

describe("loadVoicePage", () => {
  it("counts a title as seen when it was played or filed as completed", async () => {
    const voice = await load(voiceFile("show", [[1, 2], [2, 3], [1]]));
    await addWatch({ userId: "u1", mediaId: "tmdb:movie:1", watchedOn: "2026-01-01" });
    await addEntry({ userId: "u1", mediaId: "tmdb:movie:2" });

    const all = await pageFor(voice, "all");
    expect(all.progress).toEqual({ seenCount: 2, readyCount: 2 });
    expect(all.posts[1].titles.map((title) => title.status)).toEqual(["completed", null]);

    const ready = await pageFor(voice, "ready");
    expect(ready.titles).toEqual(["post 1", "post 3"]);
  });

  it("shows a guest every post and no progress", async () => {
    const voice = await load(voiceFile("show", [[1], [2]]));

    const page = await pageFor(voice, "ready", null);

    expect(page).toMatchObject({ filter: "all", progress: null, titles: ["post 1", "post 2"] });
  });

  it("lists only the posts with a quote, for a guest too", async () => {
    const show = voiceFile("show", [[1], [2], [3]]);
    show.posts[1].mentions = [{ title: movieKey(2) }];
    const voice = await load(show);

    const page = await pageFor(voice, "quoted", null);

    expect(page).toMatchObject({ filter: "quoted", quotedCount: 2, titles: ["post 1", "post 3"] });
  });

  it("splits the posts into pages", async () => {
    const posts = Array.from({ length: POSTS_PER_PAGE + 1 }, (_, index) => [index + 1]);
    const voice = await load(voiceFile("show", posts));

    const second = await loadVoicePage(voice, { userId: null, filter: "all", page: 2 });

    expect(second.pageCount).toBe(2);
    expect(second.posts.map((post) => post.title)).toEqual([`post ${POSTS_PER_PAGE + 1}`]);
  });
});

describe("loadOpinions", () => {
  const filmsOf = (opinions: Opinion[]) => opinions.map((opinion) => opinion.film.title);

  it("takes one film from each post before a second from any", async () => {
    await load(voiceFile("show", [[1, 2, 3], [4]]));

    expect(filmsOf(await loadOpinions({ limit: 3 }))).toEqual(["Film 1", "Film 4", "Film 2"]);
  });

  it("gives every quote of a film, and the page of the post it is from", async () => {
    await load(talkShow());
    await load(voiceFile("other", [[3]]));

    const opinions = await loadOpinions({ voiceSlug: "show", limit: 5 });

    expect(filmsOf(opinions)).toEqual(["Film 1", "Film 2"]);
    expect(opinions[0]).toMatchObject({
      quotes: [
        { clip: { src: expect.stringContaining("/voice-files/show/post-1/late.m4a") } },
        { clip: { src: expect.stringContaining("/voice-files/show/post-1/early.m4a") } },
      ],
      post: { slug: "post-1" },
      voice: { slug: "show" },
    });
  });
});

describe("loadFilmTalk", () => {
  it("features the post with audio and its other films", async () => {
    await load(talkShow());
    await load(voiceFile("written", [[1], [1], [1]]));

    expect(await loadFilmTalk("tmdb:movie:1")).toMatchObject({
      quotes: [
        { clip: { src: expect.stringContaining("/late.m4a") } },
        { clip: { src: expect.stringContaining("/early.m4a") } },
      ],
      voice: { slug: "show" },
      post: { slug: "post-1" },
      otherFilms: [{ title: "Film 2" }],
    });
  });

  it("features nothing when no quote has audio", async () => {
    await load(voiceFile("written", [[1, 2]]));

    expect(await loadFilmTalk("tmdb:movie:1")).toBeNull();
  });
});

describe("bestKnownGuests", () => {
  const guest = (name: string, personTmdbId: number, face: string | null = "/face.jpg") => ({
    name,
    personTmdbId,
    face,
    knownFor: "films",
  });
  const long = {
    slug: "long",
    guests: [guest("First", 1), guest("Second", 2), guest("Third", 3), guest("Last", 4)],
  };
  const short = {
    slug: "short",
    guests: [guest("Third", 3), guest("No photo", 5, null), guest("Regular", 6)],
  };

  it("lists each guest with a photo once, at the better of their places", () => {
    const names = bestKnownGuests([long, short], () => true).map(({ name }) => name);

    expect(names).toEqual(["First", "Third", "Second", "Regular", "Last"]);
  });

  it("keeps the place a guest has among all the guests of their show", () => {
    const some = new Set([2, 6]);

    const names = bestKnownGuests([short, long], ({ personTmdbId }) => some.has(personTmdbId));

    expect(names.map(({ name }) => name)).toEqual(["Second", "Regular"]);
  });
});

describe("loadShowTiles", () => {
  it("gives each show its hosts and its newest films once, and leaves out a person", async () => {
    await load(
      voiceFile("show", [
        [3, 1],
        [1, 2],
      ]),
    );
    await load({ ...talkShow(), slug: "hosted" });
    await load({ ...voiceFile("someone", [[4]]), kind: "person", personTmdbId: 9 });

    const rows = await loadShowTiles();

    const films = Object.fromEntries(
      rows.map((row) => [row.slug, row.films.map((film) => film.title)]),
    );
    expect(films).toEqual({
      show: ["Film 3", "Film 1", "Film 2"],
      hosted: ["Film 1", "Film 2"],
    });
    expect(rows.find((row) => row.slug === "hosted")?.hosts.map((host) => host.name)).toEqual([
      "Ana",
      "Leo",
    ]);
  });
});

describe("loadPickTiles", () => {
  /** Someone with a list of `films` from a day. */
  function pickedBy(slug: string, publishedOn: string, films: number[]): VoiceSource {
    const list = voiceFile(slug, [films]);
    return {
      ...list,
      kind: "person",
      hosts: [{ slug, name: slug, aliases: [], face: `/${slug}.jpg`, personTmdbId: 9 }],
      posts: list.posts.map((post) => ({ ...post, publishedOn })),
    };
  }

  it("lists the people of film by their newest list, without shows or other lists", async () => {
    await load(talkShow());
    await load({ ...voiceFile("influencer", [[1]]), kind: "person" });
    await load(pickedBy("ada", "2025-01-01", [5, 4, 3, 2, 1]));
    await load(pickedBy("bo", "2026-01-01", [6]));

    const picks = await loadPickTiles();

    expect(picks.map(({ slug, films }) => [slug, films.map((film) => film.title)])).toEqual([
      ["bo", ["Film 6"]],
      ["ada", ["Film 5", "Film 4", "Film 3", "Film 2"]],
    ]);
    expect((await loadPickTiles(1)).map((pick) => pick.slug)).toEqual(["bo"]);
  });
});

describe("findVoiceOfPerson", () => {
  it("prefers a person's own voice to a show they host", async () => {
    await load(talkShow());
    await load({ ...voiceFile("leo", [[3]]), kind: "person", personTmdbId: 8 });

    expect(await findVoiceOfPerson(7)).toMatchObject({ voice: { slug: "show" }, role: "host" });
    expect(await findVoiceOfPerson(8)).toMatchObject({ voice: { slug: "leo" }, role: "author" });
    expect(await findVoiceOfPerson(9)).toBeNull();
  });
});

describe("the people in a post", () => {
  it("links a name or an alias, and nobody who shares a first name", async () => {
    const { posts } = await pageFor(await load(guestShow()), "all");

    expect(posts[0].lineup).toEqual([
      { text: "Sam", href: "/person/sam-gorski-1" },
      { text: " and guest ", href: null },
      { text: "Ed Lee", href: "/person/edward-lee-3" },
    ]);
    expect(posts[1].lineup).toEqual([
      { text: "Sam", href: "/person/sam-gorski-1" },
      { text: " and guest Sam Neill", href: null },
    ]);
  });

  it("shows who was in each post, and the show's guests in the order of the file", async () => {
    const page = await pageFor(await load(guestShow()), "all");

    expect(page.posts.map((post) => post.people.map((person) => person.name))).toEqual([
      ["Sam Gorski", "Edward Lee"],
      ["Sam Gorski"],
      ["Zoë Bell", "Edward Lee"],
    ]);
    expect(page.guests).toMatchObject([
      { name: "Zoë Bell", face: null, knownFor: "stunts" },
      { name: "Edward Lee", knownFor: "food" },
    ]);
  });

  it("lists the episodes of a guest on their own page, and only links a host to the show", async () => {
    await load(guestShow());

    const guest = await loadPersonVoice(3, "u1");
    const host = await loadPersonVoice(1, "u1");

    expect(guest).toMatchObject({ slug: "show", role: "guest" });
    expect(guest?.episodes.map((post) => post.title)).toEqual(["post 1", "post 3"]);
    expect(host).toMatchObject({ slug: "show", role: "host", episodes: [] });
  });
});

describe("a guest who is quoted", () => {
  it("speaks under their own name, on a page only their post has", async () => {
    const show = guestShow();
    const talk: Talk = {
      durationSeconds: 60,
      hosts: [],
      quotes: [
        {
          title: movieKey(3),
          clip: "zoe",
          startsAtSeconds: 5,
          loudness: "5",
          lines: [{ host: "zoe-bell", main: true, text: "my stunt", starts: [0, 0.5] }],
        },
      ],
    };
    const [zoe, ed] = show.guests;
    const voice = await load({
      ...show,
      guests: [{ ...zoe, slug: "zoe-bell" }, ed],
      talks: new Map([["post-3", talk]]),
    });

    const { posts } = await pageFor(voice, "all");
    const page = await loadPostPage(voice, posts[2], null);

    expect(posts.map((post) => post.slug)).toEqual([null, null, "post-3"]);
    expect(page.people.map((person) => person.name)).toEqual(["Zoë Bell", "Edward Lee"]);
    expect(page.titles[0].quotes[0].lines[0].speaker?.name).toBe("Zoë Bell");
  });
});

describe("what the people of a show made", () => {
  it("keeps the order of the file, and none of it counts as talked about", async () => {
    const show = voiceFile("show", [[1]]);
    const own = voiceFile("own", [[8, 9]]).titles;
    const voice = await load({
      ...show,
      titles: { ...show.titles, ...own },
      made: [movieKey(9), movieKey(8)],
    });
    await addEntry({ userId: "u1", mediaId: "tmdb:movie:8" });

    const page = await pageFor(voice, "all");

    expect(page.made.map(({ title, status }) => [title, status])).toEqual([
      ["Film 9", null],
      ["Film 8", "completed"],
    ]);
    expect(voice.titleCount).toBe(1);
  });
});

describe("loadPostPage", () => {
  it("gives each title its share of the talk and its quotes in the order of the file", async () => {
    const voice = await load(talkShow());
    const post = await findPost("show", "post-1");
    if (!post) throw new Error("the post has no page");

    const page = await loadPostPage(voice, post, null);

    const leo = { name: "Leo", face: "/voice-files/show/faces/leo.jpg", href: "/person/leo-8" };
    const ana = { name: "Ana", face: "/voice-files/show/faces/ana.jpg", href: "/person/ana-7" };
    expect(page.people).toEqual([ana]);
    expect(page.titles.map((title) => title.talkSeconds)).toEqual([500, 400]);
    expect(page.titles[0].quotes).toMatchObject([
      {
        clip: { src: "/voice-files/show/post-1/late.m4a?v=1b8", loudness: "59" },
        lines: [
          { speaker: leo, main: false, text: "and this one?" },
          { speaker: ana, main: true, text: "plays first", starts: [1, 1.5] },
          { speaker: null, main: false, text: "right" },
        ],
      },
      { clip: { src: expect.stringContaining("/voice-files/show/post-1/early.m4a?v=") } },
    ]);
    expect(page.titles[1].quotes).toMatchObject([{ lines: [{ text: "another film" }] }]);
  });
});

describe("listTalk", () => {
  it("groups a title's mentions by voice, the most talkative first", async () => {
    await load(voiceFile("a-once", [[1]]));
    await load(voiceFile("b-twice", [[1], [2], [1]]));

    const talk = await listTalk("tmdb:movie:1");

    expect(talk.map((voice) => [voice.slug, voice.mentions.map((m) => m.postTitle)])).toEqual([
      ["b-twice", ["post 1", "post 3"]],
      ["a-once", ["post 1"]],
    ]);
  });
});
