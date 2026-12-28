import { describe, expect, it } from "vite-plus/test";
import { initials } from "./initials";

describe("initials", () => {
  it("takes the first and last word", () => {
    expect(initials("Ennio Morricone")).toBe("EM");
    expect(initials("Bong Joon-ho")).toBe("BJ");
    expect(initials("  Zendaya ")).toBe("Z");
    expect(initials("")).toBe("");
  });
});
