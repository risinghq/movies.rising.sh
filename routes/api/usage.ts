import { defineHandler } from "void";
import { countUsage } from "@/domain/usage";
import { parseUsage } from "@/shared/usage";

// Anyone may be counted, so this takes no account. It keeps a total and nothing
// about who sent it. Browsers name their own site here; other clients rarely do.
export const POST = defineHandler(async (c) => {
  if (c.req.header("sec-fetch-site") !== "same-origin") return c.body(null, 403);

  const usage = parseUsage(await c.req.json().catch(() => null));
  if (!usage) return c.body(null, 400);

  await countUsage(usage, Date.now());
  return c.body(null, 204);
});
