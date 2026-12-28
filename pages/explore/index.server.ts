import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { loadOpinions } from "@/read-models/opinions";
import { listFrequentGuests } from "@/domain/voices/people";
import { listSharedTitles, listVoices } from "@/domain/voices/voices";
import { voiceTiles } from "@/read-models/voice-tiles";
import { sharedRead } from "@/shared/edge-cache";
import { pageHead } from "@/shared/head";

const OPINIONS = 6;
// One large and two rows of four beside it. On a phone, two beside it and two rows of three.
const SHARED_FILMS = 9;
const GUESTS = 8;

export type Props = InferProps<typeof loader>;

async function loadExplore() {
  const voices = await listVoices();
  const [opinions, sharedFilms, guests, tiles] = await Promise.all([
    loadOpinions({ limit: OPINIONS }),
    listSharedTitles(SHARED_FILMS),
    listFrequentGuests(voices, GUESTS),
    voiceTiles(voices),
  ]);
  return { opinions, sharedFilms, guests, voices: tiles };
}

export const loader = defineHandler(() => sharedRead("explore", loadExplore));

export const head = defineHead<Props>((c) =>
  pageHead({
    title: "explore",
    canonicalPath: c.req.path,
    description: "Find your next film through the shows and people who talk about them.",
  }),
);
