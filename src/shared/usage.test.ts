import { describe, expect, it } from "vite-plus/test";
import { parseUsage, placeOf } from "./usage";

describe("placeOf", () => {
  it.each([
    ["/explore", "explore"],
    ["/voices/a-show", "voice"],
    ["/voices/a-show/a-post", "post"],
    ["/media/a-film-1", "film"],
    ["/media/a-film-1/talk", "film"],
    ["/", "other"],
    ["/u/someone", "other"],
  ])("reads %s as %s", (pathname, place) => {
    expect(placeOf(pathname)).toBe(place);
  });
});

describe("parseUsage", () => {
  it("keeps the event and the place, and nothing else that was sent", () => {
    const body = { event: "quote_played", place: "film", user: "u1" };
    expect(parseUsage(body)).toEqual({ event: "quote_played", place: "film" });
  });

  it.each([
    [null],
    ["quote_played"],
    [{ event: "quote_played" }],
    [{ event: "other", place: "film" }],
    [{ event: "quote_played", place: "/media/a-film-1" }],
  ])("refuses %j", (body) => {
    expect(parseUsage(body)).toBeNull();
  });
});
