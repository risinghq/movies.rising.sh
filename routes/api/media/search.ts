import { defineHandler } from "void";
import { getUser } from "void/auth";
import { logger } from "void/log";
import { searchCatalog } from "@/services/media-catalog";

export const GET = defineHandler(async (c) => {
  const q = c.req.query("q")?.trim() ?? "";
  const limitInput = Number.parseInt(c.req.query("limit") ?? "20", 10);
  const limit = Number.isFinite(limitInput) ? limitInput : 20;

  if (!q) {
    return c.json({ error: "q is required" }, 400);
  }

  try {
    return await searchCatalog({ query: q, limit, userId: getUser()?.id ?? null });
  } catch (error) {
    logger.error("media search failed", { error: String(error) });
    return c.json({ error: "search failed" }, 502);
  }
});
