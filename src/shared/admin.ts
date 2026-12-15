import type { Context } from "hono";
import { requireAuth } from "void/auth";

/** The signed-in admin, or null. Callers answer null with a 404 so the page does not exist for others. */
export function adminUser(c: Context): { id: string } | null {
  const user = requireAuth(c);
  return c.get("role") === "admin" ? user : null;
}
