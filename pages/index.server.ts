import { defineHandler } from "void";
import type { InferProps } from "void";
import { getUser } from "void/auth";
import { entriesWithProgress, libraryGenres } from "@/domain/tracking/library-entries";
import { userRatingSystem } from "@/domain/user";
import { loadOpinions } from "@/read-models/opinions";
import { loadShowTiles } from "@/read-models/show-tiles";
import { loadComingUp } from "@/read-models/coming-up";
import { continueWatching } from "@/shared/continue-watching";
import { readChoice } from "@/shared/view-choices";

export type Props = InferProps<typeof loader>;

const HOME_OPINIONS = 4;

async function loadGuestHome() {
  const [opinions, shows] = await Promise.all([
    loadOpinions({ limit: HOME_OPINIONS }),
    loadShowTiles(),
  ]);
  return { opinions, shows };
}

function savedView(cookies: string | undefined) {
  return {
    layout: readChoice(cookies, "library-layout"),
    status: readChoice(cookies, "library-status"),
    type: readChoice(cookies, "library-type"),
    sort: readChoice(cookies, "library-sort"),
  };
}

export const loader = defineHandler(async (c) => {
  const user = getUser();
  const [entries, genres] = user
    ? await Promise.all([entriesWithProgress(user.id), libraryGenres(user.id)])
    : [[], {}];

  const [comingUp, guest] = await Promise.all([
    loadComingUp(entries),
    user ? null : loadGuestHome(),
  ]);

  // The rotation is cut here so the server's clock decides the window once.
  return {
    user,
    entries,
    genres,
    rotation: continueWatching(entries, Date.now()),
    comingUp,
    guest,
    ratingSystem: userRatingSystem(user),
    view: savedView(c.req.header("cookie")),
  };
});
