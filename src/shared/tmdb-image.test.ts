import { describe, expect, it } from "vite-plus/test";
import { proxiedImageSource } from "./tmdb-image";

describe("proxiedImageSource", () => {
  it("builds the TMDB URL for a known size and a plain file name", () => {
    expect(proxiedImageSource("w342", "abc_DEF-1.jpg")).toBe(
      "https://image.tmdb.org/t/p/w342/abc_DEF-1.jpg",
    );
  });

  it("refuses anything that could leave the image path", () => {
    expect(proxiedImageSource("w342", "..%2Fx.jpg")).toBeNull();
    expect(proxiedImageSource("w342", "a/b.jpg")).toBeNull();
    expect(proxiedImageSource("w342", "x.svg")).toBeNull();
    expect(proxiedImageSource("w9999", "x.jpg")).toBeNull();
  });
});
