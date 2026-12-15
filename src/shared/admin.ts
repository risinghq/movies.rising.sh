import { requireAuth } from "void/auth";
import { getUserProfile } from "@/domain/user";

type HandlerContext = Parameters<typeof requireAuth>[0];

/** The signed-in admin, or null. Callers answer null with a 404 so the page does not exist for others. */
export async function adminUser(c: HandlerContext): Promise<{ id: string } | null> {
  const user = requireAuth(c);
  const profile = await getUserProfile(user.id);
  return profile?.role === "admin" ? user : null;
}
