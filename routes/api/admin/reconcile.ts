import { defineHandler } from "void";
import { reconcileNow } from "@/services/catalog-admin";
import { adminUser } from "@/shared/admin";

export const POST = defineHandler(async (c) => {
  const admin = await adminUser(c);
  if (!admin) return c.notFound();
  return c.json({ ok: true, enqueued: await reconcileNow(admin.id) });
});
