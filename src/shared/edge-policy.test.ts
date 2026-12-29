import { describe, expect, it } from "vite-plus/test";
import { edgeHeaders } from "./edge-policy";

const POLICY = "Cloudflare-CDN-Cache-Control";

const ask = (path: string, headers: Record<string, string> = {}) =>
  new Request(`https://movies.example${path}`, { headers });

const answer = (headers: Record<string, string> = {}, status = 200) =>
  new Response("", { status, headers });

describe("edgeHeaders", () => {
  it("keeps a guest's page, apart from any request with a cookie", () => {
    const headers = edgeHeaders(ask("/media/gremlins-927"), answer());

    expect(headers[POLICY]).toContain("max-age=3600");
    expect(headers.Vary).toBe("Cookie");
  });

  it.each([
    ["a request with a cookie", ask("/explore", { Cookie: "session=1" }), answer()],
    ["a page that belongs to a person", ask("/u/ana"), answer()],
    ["a page that was not found", ask("/media/nope"), answer({}, 404)],
    ["a page that sets a cookie", ask("/explore"), answer({ "Set-Cookie": "a=1" })],
    ["a page that failed to load", ask("/company/a24"), answer({ "Cache-Control": "no-store" })],
    ["an answer that names no policy", ask("/api/tracking/library"), answer()],
    ["a private answer", ask("/api/user"), answer({ "Cache-Control": "private, no-cache" })],
  ])("keeps nothing of %s", (_name, request, response) => {
    expect(edgeHeaders(request, response)).toEqual({ [POLICY]: "no-store" });
  });

  it("leaves a public answer the policy its route wrote", () => {
    const image = answer({ "Cache-Control": "public, max-age=2592000, immutable" });

    expect(edgeHeaders(ask("/img/w342/a.jpg"), image)).toEqual({});
  });
});
