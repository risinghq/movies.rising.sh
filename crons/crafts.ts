import { defineScheduled } from "void";
import { logger } from "void/log";
import { refreshCrafts } from "@/services/crafts";

// Often, so a new database is filled soon. Most runs read one row and stop.
export const cron = "7,22,37,52 * * * *";

export default defineScheduled(async () => {
  const count = await refreshCrafts().catch((error: Error) => {
    // The message of a failed query holds only the statement. D1 says why in the cause.
    const { message } = error.cause instanceof Error ? error.cause : error;
    logger.error("crafts: ranking failed", { message });
    throw error;
  });
  if (count !== null) logger.info("crafts: ranked people", { count });
});
