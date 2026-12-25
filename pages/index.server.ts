import { defineHandler } from "void";
import type { InferProps } from "void";
import { getUser } from "void/auth";
import { entriesWithProgress } from "@/domain/tracking/library-entries";
import { userRatingSystem } from "@/domain/user";
import { loadVoiceRows } from "@/read-models/voice-rows";
import { continueWatching } from "@/shared/continue-watching";

export type Props = InferProps<typeof loader>;

const HOME_VOICES = 4;

export const loader = defineHandler(async () => {
  const user = getUser();
  const entries = user ? await entriesWithProgress(user.id) : [];

  // The rotation is cut here so the server's clock decides the window once.
  return {
    user,
    entries,
    rotation: continueWatching(entries, Date.now()),
    voices: user ? [] : await loadVoiceRows(HOME_VOICES),
    ratingSystem: userRatingSystem(user),
  };
});
