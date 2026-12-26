import { defineHandler } from "void";
import type { InferProps } from "void";
import { getUser } from "void/auth";
import { entriesWithProgress } from "@/domain/tracking/library-entries";
import { userRatingSystem } from "@/domain/user";
import { loadOpinions } from "@/read-models/opinions";
import { loadVoiceRows } from "@/read-models/voice-rows";
import { continueWatching } from "@/shared/continue-watching";

export type Props = InferProps<typeof loader>;

const HOME_OPINIONS = 2;
const HOME_VOICES = 4;

async function loadGuestHome() {
  const [opinions, voices] = await Promise.all([
    loadOpinions({ limit: HOME_OPINIONS }),
    loadVoiceRows(HOME_VOICES),
  ]);
  return { opinions, voices };
}

export const loader = defineHandler(async () => {
  const user = getUser();
  const entries = user ? await entriesWithProgress(user.id) : [];

  // The rotation is cut here so the server's clock decides the window once.
  return {
    user,
    entries,
    rotation: continueWatching(entries, Date.now()),
    guest: user ? null : await loadGuestHome(),
    ratingSystem: userRatingSystem(user),
  };
});
