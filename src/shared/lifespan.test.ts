import { describe, expect, it } from "vite-plus/test";
import { lifespanText } from "./lifespan";

const now = new Date("2026-05-10T03:00:00Z");

describe("lifespanText", () => {
  it.each([
    ["no dates", null, null, null],
    ["only a death date", null, "2000-06-30", "died 2000-06-30"],
    ["birthday today", "1970-05-10", null, "born 1970-05-10 (age 56)"],
    ["birthday tomorrow", "1970-05-11", null, "born 1970-05-11 (age 55)"],
    ["born later this year", "1970-12-01", null, "born 1970-12-01 (age 55)"],
    ["died before a birthday", "1930-07-01", "2000-06-30", "1930-07-01 to 2000-06-30 (aged 69)"],
    ["died on a birthday", "1930-06-30", "2000-06-30", "1930-06-30 to 2000-06-30 (aged 70)"],
    ["death date before birth", "2000-01-01", "1990-01-01", "2000-01-01 to 1990-01-01"],
    ["unparseable birthday", "unknown", null, "born unknown"],
  ])("%s", (_, birthday, deathday, expected) => {
    expect(lifespanText(birthday, deathday, now)).toBe(expected);
  });
});
