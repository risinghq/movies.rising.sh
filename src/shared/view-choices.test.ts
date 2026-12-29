import { describe, expect, it } from "vite-plus/test";
import { choiceCookie, readChoice } from "./view-choices";

describe("readChoice", () => {
  it("reads back what was saved, beside other cookies", () => {
    const [saved] = choiceCookie("library-layout", "list").split("; ");

    expect(readChoice(`session=1; ${saved}; library-sort=title`, "library-layout")).toBe("list");
  });

  it.each([
    ["no cookie at all", undefined],
    ["another choice only", "search-layout=list"],
    ["a value this app does not know", "library-layout=table"],
  ])("falls back to the default with %s", (_name, cookies) => {
    expect(readChoice(cookies, "library-layout")).toBe("grid");
  });
});
