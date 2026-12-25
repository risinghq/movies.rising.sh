import { beforeEach, describe, expect, it } from "vite-plus/test";
import { resetDb } from "@/test/d1";
import { countUsage, listUsage } from "./usage";

const at = (day: string) => Date.parse(`${day}T12:00:00Z`);

beforeEach(resetDb);

describe("listUsage", () => {
  it("adds up the days it is asked for, by kind of page", async () => {
    await countUsage({ event: "quote_played", place: "film" }, at("2026-01-01"));
    await countUsage({ event: "quote_played", place: "film" }, at("2026-01-02"));
    await countUsage({ event: "quote_played", place: "film" }, at("2026-01-03"));
    await countUsage({ event: "quote_played", place: "film" }, at("2026-01-03"));
    await countUsage({ event: "film_added", place: "post" }, at("2026-01-03"));

    const usage = await listUsage(2, at("2026-01-03"));

    expect(usage).toContainEqual({
      place: "film",
      quote_played: 3,
      quote_finished: 0,
      film_added: 0,
    });
    expect(usage).toContainEqual({
      place: "post",
      quote_played: 0,
      quote_finished: 0,
      film_added: 1,
    });
  });
});
