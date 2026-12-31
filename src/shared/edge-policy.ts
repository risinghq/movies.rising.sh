// Cloudflare keeps responses in front of the Worker, near the visitor. It keeps a
// response that names no policy for two hours, and it ignores cookies unless
// `Vary` lists them. So every response leaves with a policy, and the default is
// to keep nothing.

/** Read by Cloudflare alone, which takes it off the response. */
const EDGE_POLICY = "Cloudflare-CDN-Cache-Control";

const KEEP_AN_HOUR = "max-age=3600, stale-while-revalidate=86400";
const KEEP_NOTHING = "no-store";

/** Pages that are the same for every guest. */
const GUEST_PAGES = new Set(["/", "/about", "/crafts", "/explore", "/login", "/picks", "/studios"]);
const GUEST_SECTIONS = ["/company/", "/crafts/", "/media/", "/person/", "/voices/"];

const isGuestPage = (path: string) =>
  GUEST_PAGES.has(path) || GUEST_SECTIONS.some((section) => path.startsWith(section));

/** A cookie can carry a session, so only a request without one is surely a guest's. */
const isFromGuest = ({ headers }: Request) =>
  !headers.has("Cookie") && !headers.has("Authorization");

const policyOf = ({ headers }: Response) => headers.get("Cache-Control") ?? "";

const isSharedPage = (request: Request, response: Response) =>
  request.method === "GET" &&
  response.status === 200 &&
  isFromGuest(request) &&
  !response.headers.has("Set-Cookie") &&
  !/no-store|private/.test(policyOf(response)) &&
  isGuestPage(new URL(request.url).pathname);

const isDeclaredPublic = (response: Response) => policyOf(response).startsWith("public");

/** The headers a response still needs before it leaves the Worker. */
export function edgeHeaders(request: Request, response: Response): Record<string, string> {
  if (isSharedPage(request, response)) {
    return {
      [EDGE_POLICY]: KEEP_AN_HOUR,
      // The browser asks again each time: its next request may be a member's.
      "Cache-Control": "public, max-age=0, must-revalidate",
      Vary: "Cookie",
    };
  }

  return isDeclaredPublic(response) ? {} : { [EDGE_POLICY]: KEEP_NOTHING };
}
