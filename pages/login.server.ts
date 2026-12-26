import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { getUser } from "void/auth";
import { pageHead } from "@/shared/head";
import { safeNextPath } from "@/shared/next-path";

export type Props = InferProps<typeof loader>;

// A signed-in user has nothing to do here; signing in again would only swap
// accounts without signing out first.
export const loader = defineHandler((c) => {
  const next = safeNextPath(c.req.query("next"));
  if (getUser()) return c.redirect(next);
  return { next, isNew: c.req.query("new") !== undefined };
});

export const head = defineHead(() => pageHead({ title: "sign in" }));
