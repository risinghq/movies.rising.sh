import { defineMiddleware, type CloudContext as Context } from "void";
import { getUser } from "void/auth";
import { userContext, type UserRole } from "@/domain/user";
import { loginHref } from "@/shared/next-path";

// Pages the username prompt must not block: itself, and the auth screens a
// signed-in user can still reach.
const USERNAME_EXEMPT = new Set(["/welcome", "/login", "/reset-password"]);

// Sections that only make sense for a signed-in user. A guest is sent to sign
// in and brought back, instead of a bare 401 from the loader's requireAuth.
const SIGNED_IN_SECTIONS = ["/settings", "/import", "/welcome"];

/** A page request, document or page data. API calls and assets are not. */
function isPageRequest(c: Context): boolean {
  if (c.req.method !== "GET" || c.req.path.startsWith("/api/")) return false;
  return (
    c.req.header("x-voidpages") === "true" || c.req.header("accept")?.includes("text/html") === true
  );
}

function inSignedInSection(path: string): boolean {
  return SIGNED_IN_SECTIONS.some((section) => path === section || path.startsWith(`${section}/`));
}

function guestNeedsSignIn(c: Context): boolean {
  return inSignedInSection(c.req.path) && isPageRequest(c);
}

function needsUsernamePage(c: Context): boolean {
  return !USERNAME_EXEMPT.has(c.req.path) && isPageRequest(c);
}

function requestPath(c: Context): string {
  return c.req.path + new URL(c.req.url).search;
}

export default defineMiddleware(async (c, next) => {
  // Build files that still reach the Worker (CSS, fonts) need no user context.
  if (c.req.path.startsWith("/assets/")) {
    await next();
    return;
  }

  const user = getUser();

  if (!user) {
    if (guestNeedsSignIn(c)) return c.redirect(loginHref(requestPath(c)));
    c.set("role", "anonymous" satisfies UserRole);
    c.set("shared", { user: null, role: "anonymous" satisfies UserRole });
    await next();
    return;
  }

  // Void marks a signed-in response `private, no-store` unless the route sets
  // its own policy, and the client drops `no-store` page data from its prefetch
  // cache, so a hover prefetch would be fetched again on click. `private,
  // no-cache` still keeps shared caches out; Void keeps it as the route policy.
  if (c.req.method === "GET" && c.req.header("x-voidpages") === "true") {
    c.header("Cache-Control", "private, no-cache");
  }

  const ctx = userContext(user);
  if (!ctx.username && needsUsernamePage(c)) {
    return c.redirect(`/welcome?next=${encodeURIComponent(requestPath(c))}`);
  }
  c.set("role", ctx.role);
  c.set("shared", {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      username: ctx.username,
      visibility: ctx.visibility,
    },
    role: ctx.role,
  });

  await next();
});
