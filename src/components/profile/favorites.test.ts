import { describe, expect, it } from "vite-plus/test";
import { collapsedItemClass, collapsedToggleClass, initials } from "./favorites";

describe("collapsedItemClass", () => {
  it("shows the first three everywhere", () => {
    expect([0, 1, 2].map(collapsedItemClass)).toEqual(["", "", ""]);
  });

  it("shows the fourth and fifth from sm, the sixth and seventh from lg", () => {
    expect([3, 4, 5, 6].map(collapsedItemClass)).toEqual([
      "hidden sm:block",
      "hidden sm:block",
      "hidden lg:block",
      "hidden lg:block",
    ]);
  });
});

describe("collapsedToggleClass", () => {
  it("hides the toggle where every item fits on one line", () => {
    expect(collapsedToggleClass(2)).toBe("hidden");
    expect(collapsedToggleClass(3)).toBe("hidden");
    expect(collapsedToggleClass(4)).toBe("sm:hidden");
    expect(collapsedToggleClass(6)).toBe("lg:hidden");
    expect(collapsedToggleClass(7)).toBe("lg:hidden");
  });

  it("always shows the toggle past seven", () => {
    expect(collapsedToggleClass(8)).toBe("");
  });
});

describe("initials", () => {
  it("takes the first and last word", () => {
    expect(initials("Ennio Morricone")).toBe("EM");
    expect(initials("Bong Joon-ho")).toBe("BJ");
    expect(initials("  Zendaya ")).toBe("Z");
    expect(initials("")).toBe("");
  });
});
