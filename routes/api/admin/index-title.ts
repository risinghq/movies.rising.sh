import { defineHandler } from "void";
import { indexTitle } from "@/services/catalog-admin";
import { adminUser } from "@/shared/admin";

export const POST = defineHandler(async (c) => {
  const admin = await adminUser(c);
  if (!admin) return c.notFound();

  const body = (await c.req.json()) as { slug?: string };
  const slug = body.slug?.trim();
  if (!slug) return c.json({ error: "slug required" }, 400);

  const found = await indexTitle(slug, admin.id);
  return found ? c.json({ ok: true }) : c.json({ error: "no stored title has that slug" }, 404);
});
