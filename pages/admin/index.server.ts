import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { adminOverview } from "@/services/catalog-admin";
import { adminUser } from "@/shared/admin";
import { pageHead } from "@/shared/head";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  if (!(await adminUser(c))) return c.notFound();
  return adminOverview();
});

export const head = defineHead<Props>(() => pageHead({ title: "catalog", noindex: true }));
