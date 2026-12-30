import { defineScheduled } from "void";
import { logger } from "void/log";
import { refreshCrafts } from "@/services/crafts";

// Hourly, so a new database is filled soon. Most runs read one row and stop.
export const cron = "7 * * * *";

export default defineScheduled(async () => {
  const count = await refreshCrafts();
  if (count !== null) logger.info("crafts: ranked people", { count });
});
