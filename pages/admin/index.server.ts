import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { listUsage } from "@/domain/usage";
import { adminOverview } from "@/services/catalog-admin";
import { adminUser } from "@/shared/admin";
import { pageHead } from "@/shared/head";

const USAGE_DAYS = 30;

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  if (!(await adminUser(c))) return c.notFound();

  const [catalog, usage] = await Promise.all([adminOverview(), listUsage(USAGE_DAYS, Date.now())]);
  return { ...catalog, usage, usageDays: USAGE_DAYS };
});

export const head = defineHead<Props>(() => pageHead({ title: "catalog", noindex: true }));
