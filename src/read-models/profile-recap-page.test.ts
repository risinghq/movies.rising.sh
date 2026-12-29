import { beforeEach, describe, expect, it } from "vite-plus/test";
import { resetDb } from "@/test/d1";
import { addDetails, addMedia, addUser, addWatch } from "@/test/fixtures";
import { profileRecapPage } from "./profile-recap-page";

const today = new Date("2026-06-15T12:00:00Z");

function viewRecap(year: string, username = "dubu") {
  return profileRecapPage({ username, year, viewerId: null, today });
}

// dubu watched one movie in 2025 and one in 2026; hidden is private.
beforeEach(async () => {
  await resetDb();
  await addUser({ id: "user-1", username: "dubu" });
  await addUser({ id: "user-2", username: "hidden", visibility: "private" });
  const mediaId = await addMedia({ tmdbId: 1 });
  await addWatch({ userId: "user-1", mediaId, watchedOn: "2025-03-01" });
  await addWatch({ userId: "user-1", mediaId, watchedOn: "2026-02-01" });
  await addWatch({ userId: "user-2", mediaId, watchedOn: "2025-03-01" });
});

describe("profileRecapPage", () => {
  it.each([
    { name: "a private profile", username: "hidden", year: "2025" },
    { name: "an invalid year", username: "dubu", year: "nope" },
    { name: "a year with no activity", username: "dubu", year: "2024" },
  ])("returns not_found for $name", async (c) => {
    await expect(viewRecap(c.year, c.username)).resolves.toEqual({ kind: "not_found" });
  });

  it("locks the current year for visitors before December", async () => {
    await expect(viewRecap("2026")).resolves.toMatchObject({
      kind: "recap",
      recapAccess: "locked",
      wrapped: null,
    });
  });

  it("loads the wrapped summary for a past year", async () => {
    await expect(viewRecap("2025")).resolves.toMatchObject({
      kind: "recap",
      recapAccess: "open",
      wrapped: { year: 2025 },
    });
  });

  it("credits the leading actors and the jobs it shows, of that year only", async () => {
    const cast = ["Ada", "Bo", "Cy", "Di", "Ed", "Flo"];
    const crew = { Director: "Gus", "Assistant Accountant": "Hal" };
    const [seen, later] = [await addMedia({ tmdbId: 2 }), await addMedia({ tmdbId: 3 })];
    await addDetails({ mediaId: seen, cast, crew });
    await addDetails({ mediaId: later, cast: ["Ivy"], crew: { Director: "Jo" } });
    await addWatch({ userId: "user-1", mediaId: seen, watchedOn: "2025-04-01" });
    await addWatch({ userId: "user-1", mediaId: later, watchedOn: "2026-04-01" });

    const page = await viewRecap("2025");
    const wrapped = page.kind === "recap" ? page.wrapped : null;
    const namesOf = (people: { name: string }[] = []) => people.map(({ name }) => name).sort();

    expect(namesOf(wrapped?.topActors)).toEqual(["Ada", "Bo", "Cy", "Di", "Ed"]);
    expect(namesOf(wrapped?.topDirectors)).toEqual(["Gus"]);
    expect(namesOf(wrapped?.topCrew)).toEqual([]);
  });

  it("compares the year with the one before, and its genres with every earlier year", async () => {
    const [older, seen] = [await addMedia({ tmdbId: 2 }), await addMedia({ tmdbId: 3 })];
    await addDetails({ mediaId: older, genres: ["Drama"] });
    await addDetails({ mediaId: seen, genres: ["Drama", "Western"] });
    await addWatch({ userId: "user-1", mediaId: older, watchedOn: "2023-12-31" });
    await addWatch({ userId: "user-1", mediaId: older, watchedOn: "2024-01-01" });
    await addWatch({ userId: "user-1", mediaId: seen, watchedOn: "2025-04-01" });

    await expect(viewRecap("2025")).resolves.toMatchObject({
      wrapped: { history: { previous: { year: 2024, watchCount: 1 }, newGenres: ["Western"] } },
    });
  });
});
