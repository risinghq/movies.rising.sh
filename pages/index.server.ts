import { defineHandler } from "void";
import type { InferProps } from "void";
import { getUser } from "void/auth";
import { listMedia } from "@/domain/catalog/media";
import { entriesWithProgress } from "@/domain/tracking/library-entries";
import { userRatingSystem } from "@/domain/user";
import { continueWatching } from "@/shared/continue-watching";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async () => {
  const user = getUser();
  const entries = user ? await entriesWithProgress(user.id) : [];

  // Members browse through /search; guests need catalog rows for the landing page.
  // The rotation is cut here so the server's clock decides the window once.
  return {
    user,
    entries,
    rotation: continueWatching(entries, Date.now()),
    catalog: user ? [] : await listMedia({ limit: 24 }),
    ratingSystem: userRatingSystem(user),
  };
});
