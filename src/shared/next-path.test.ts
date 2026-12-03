import { describe, expect, it } from "vite-plus/test";
import { loginHref, safeNextPath } from "./next-path";

describe("loginHref", () => {
  it("round-trips a path with its query through safeNextPath", () => {
    const href = loginHref("/import?id=a&b=1");
    expect(href).toBe("/login?next=%2Fimport%3Fid%3Da%26b%3D1");
    const next = new URL(href, "https://x.test").searchParams.get("next");
    expect(safeNextPath(next)).toBe("/import?id=a&b=1");
  });
});

describe("safeNextPath", () => {
  it("keeps a same-origin path with its query", () => {
    expect(safeNextPath("/search?q=heat")).toBe("/search?q=heat");
  });

  it("falls back to the home page for anything off-site or missing", () => {
    for (const value of [null, "", "https://evil.test", "//evil.test", "/\\evil.test"]) {
      expect(safeNextPath(value)).toBe("/");
    }
  });
});
