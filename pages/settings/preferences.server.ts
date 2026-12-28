import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { pageHead } from "@/shared/head";
import { requireAuth } from "void/auth";
import { getUserProfile } from "@/domain/user";
import { readChoice } from "@/shared/view-choices";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const profile = await getUserProfile(requireAuth(c).id);
  return profile
    ? {
        profile: { ratingSystem: profile.ratingSystem, timeZone: profile.timeZone },
        theme: readChoice(c.req.header("cookie"), "theme-choice"),
      }
    : c.notFound();
});

export const head = defineHead<Props>(() => pageHead({ title: "preferences", noindex: true }));
