import { beforeEach, describe, expect, it } from "vite-plus/test";
import { findCraftOfPerson, listCraftPeople } from "@/domain/catalog/crafts";
import { toPersonId } from "@/domain/catalog/people";
import { resetDb } from "@/test/d1";
import { addDetails, addManyMedia, addMedia } from "@/test/fixtures";
import { refreshCrafts } from "./crafts";

const DAY_MS = 24 * 60 * 60 * 1000;

let nextFilm = 1;

async function addFilms(count: number, voteCount: number, crew: Record<string, string>) {
  for (let made = 0; made < count; made++) {
    const mediaId = await addMedia({ tmdbId: nextFilm++, voteCount });
    await addDetails({ mediaId, crew });
  }
}

async function addFilmsWithoutCrew(count: number, voteCount: number) {
  await addManyMedia(Array.from({ length: count }, () => ({ tmdbId: nextFilm++, voteCount })));
}

const namesOf = async (craft: string) => (await listCraftPeople(craft)).map(({ name }) => name);

beforeEach(async () => {
  await resetDb();
  nextFilm = 1;
});

describe("refreshing the crafts", () => {
  it("puts a career on well-known films before a single huge one", async () => {
    await addFilms(3, 30_000, { "Stunt Coordinator": "Three Hits" });
    await addFilms(8, 9_000, { "Stunt Coordinator": "Long Career" });
    await addFilms(2, 40_000, { "Stunt Coordinator": "Too Few" });
    await addFilms(5, 100, { "Stunt Coordinator": "Little Seen" });

    await refreshCrafts(0);

    expect(await namesOf("stunt-coordinators")).toEqual(["Long Career", "Three Hits"]);
  });

  it("counts a film once for someone credited under two jobs of a craft", async () => {
    await addFilms(2, 9_000, {
      "Special Effects Supervisor": "Two Hats",
      "Special Effects Coordinator": "Two Hats",
    });

    await refreshCrafts(0);

    expect(await namesOf("special-effects-supervisors")).toEqual([]);
  });

  it("shows the best-known films of a person, and finds the craft from the person", async () => {
    await addFilms(3, 5_000, { "Foley Artist": "Footsteps" });
    await addFilms(2, 20_000, { "Foley Artist": "Footsteps" });

    await refreshCrafts(0);

    const [person] = await listCraftPeople("foley-artists");
    expect(person.films.slice(0, 2).map((film) => film.title)).toEqual(["Title 4", "Title 5"]);
    expect(person.films).toHaveLength(4);
  });

  it("adds up a career across more films than one statement can ask for", async () => {
    await addFilms(2, 30_000, { "Stunt Coordinator": "Both Ends" });
    await addFilmsWithoutCrew(100, 9_000);
    await addFilms(1, 3_000, { "Stunt Coordinator": "Both Ends" });

    await refreshCrafts(0);

    expect(await namesOf("stunt-coordinators")).toEqual(["Both Ends"]);
  });

  it("waits a week before it ranks again", async () => {
    await addFilms(3, 9_000, { Director: "First" });
    expect(await refreshCrafts(1)).toBe(1);
    await addFilms(3, 9_000, { Director: "Second" });

    expect(await refreshCrafts(1 + 6 * DAY_MS)).toBeNull();
    expect(await refreshCrafts(1 + 7 * DAY_MS)).toBe(2);
    expect(await namesOf("directors")).toHaveLength(2);
  });
});

describe("the craft of a person", () => {
  it("is the one they stand highest in", async () => {
    await addFilms(4, 9_000, { Director: "Above", Editor: "Both" });
    await addFilms(3, 9_000, { Director: "Both" });
    await refreshCrafts(0);

    const both = (await listCraftPeople("editors"))[0];
    const personId = toPersonId(Number(both.slug.split("-").at(-1)));

    expect(await findCraftOfPerson(personId)).toBe("editors");
    expect(await findCraftOfPerson("person:none")).toBeNull();
  });
});
