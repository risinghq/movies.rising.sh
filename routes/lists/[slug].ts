import { defineHandler } from "void";

// The three lists published at /lists before voices replaced them.
const VOICE_OF_LIST: Record<string, string> = {
  "son-suk-ku-four-favorites": "son-suk-ku",
  "impossible-plot-twists": "nicohabladecine",
  "anime-films-more-people-should-see": "desiiotaku",
};

export const GET = defineHandler((c) => {
  const voice = VOICE_OF_LIST[c.req.param("slug") as string];
  return c.redirect(voice ? `/voices/${voice}` : "/explore", 301);
});
