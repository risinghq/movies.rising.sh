import { defineScheduled } from "void";
import { logger } from "void/log";
import { reconcileScheduled } from "@/services/catalog-admin";

export const cron = "*/15 * * * *";

export default defineScheduled(async () => {
  const count = await reconcileScheduled();
  if (count > 0) logger.info("reconcile: enqueued media-details refresh", { count });
});
