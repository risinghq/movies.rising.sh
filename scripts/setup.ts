// Loads the committed catalog fixtures and voices into the database. The default
// target is the local database, after applying migrations. `--remote` seeds the
// deployed D1 database instead; `void deploy` has already applied its migrations.
import { readFileSync } from "node:fs";
import { executeSql, insertRows, run } from "./sql";
import { readVoices } from "./voice-file";
import { voiceStatements } from "./voice-sql";

type MediaFixture = {
  id: string;
  mediaType: string;
  tmdbId: number;
  slug: string;
  title: string;
  originalTitle: string | null;
  overview: string | null;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string | null;
  seasonCount?: number | null;
  episodeCount?: number | null;
  voteAverage: number | null;
  voteCount: number | null;
  popularity: number | null;
};

function catalogStatements(now: number): string[] {
  const media = JSON.parse(readFileSync("db/fixtures/media.json", "utf8")) as MediaFixture[];
  const rows = media.map((m) => ({
    id: m.id,
    tmdb_id: m.tmdbId,
    media_type: m.mediaType,
    slug: m.slug,
    title: m.title,
    original_title: m.originalTitle,
    overview: m.overview,
    poster_path: m.posterPath,
    backdrop_path: m.backdropPath,
    release_date: m.releaseDate,
    season_count: m.seasonCount,
    episode_count: m.episodeCount,
    vote_average: m.voteAverage,
    vote_count: m.voteCount,
    popularity: m.popularity,
    created_at: now,
    updated_at: now,
  }));
  return insertRows("media", rows, "ON CONFLICT DO NOTHING");
}

const remote = process.argv.includes("--remote");
const now = Date.now();

if (!remote) run("vp exec void db migrate");
executeSql(
  [...catalogStatements(now), ...readVoices().flatMap((voice) => voiceStatements(voice, now))],
  { remote },
);
console.log("✓ ready");
