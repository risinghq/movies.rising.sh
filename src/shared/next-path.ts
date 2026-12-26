/** A same-origin path to return to, or `/`. Rejects absolute and
 * protocol-relative URLs so `?next=` cannot send a visitor off-site. */
export function safeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return "/";
  }
  return value;
}

/** The sign-in page, open on its form for a new account. */
export const SIGN_UP_HREF = "/login?new";

/** The sign-in page, set to return to `path` afterwards. */
export function loginHref(path: string): string {
  return path === "/" ? "/login" : `/login?next=${encodeURIComponent(path)}`;
}
