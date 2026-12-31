import { sql } from "drizzle-orm";
import { index, integer, primaryKey, real, sqliteTable, text, uniqueIndex } from "void/schema-d1";
import type { MediaTier, MediaType } from "@/domain/catalog/media";
import type { IngestRunKind } from "@/domain/catalog/ingest-runs";
import type { MediaStatus } from "@/shared/media-status";
import type { LibraryStatus } from "@/shared/library-status";
import type { ImportSource, ImportState } from "@/shared/import";
import type { UsageEvent, UsagePlace } from "@/shared/usage";
import type { FilmSeriesFilm } from "@/shared/types/metadata";
import type {
  QuotedPerson,
  QuoteLine,
  TextPart,
  VoiceGuest,
  VoiceKind,
  VoicePerson,
} from "@/shared/voices";

// SQLite takes a partial index only for a query that repeats its condition word
// for word, without bound values. So the index and the query share this one.
export const wellKnown = sql`vote_count >= 2000`;

export const media = sqliteTable(
  "media",
  {
    id: text("id").primaryKey(),
    tmdbId: integer("tmdb_id").notNull(),
    mediaType: text("media_type").$type<MediaType>().notNull(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    originalTitle: text("original_title"),
    overview: text("overview"),
    tagline: text("tagline"),
    posterPath: text("poster_path"),
    backdropPath: text("backdrop_path"),
    releaseDate: text("release_date"),
    lastAirDate: text("last_air_date"),
    runtime: integer("runtime"),
    seasonCount: integer("season_count"),
    episodeCount: integer("episode_count"),
    status: text("status").$type<MediaStatus>(),
    inProduction: integer("in_production"),
    originalLanguage: text("original_language"),
    certification: text("certification"),
    imdbId: text("imdb_id"),
    voteAverage: real("vote_average"),
    voteCount: integer("vote_count"),
    popularity: real("popularity"),
    tier: text("tier").$type<MediaTier>().notNull().default("known"),
    detailsHydratedAt: integer("details_hydrated_at"),
    detailsError: text("details_error"),
    detailsDigest: text("details_digest"),
    episodesHydratedAt: integer("episodes_hydrated_at"),
    episodesError: text("episodes_error"),
    episodesDigest: text("episodes_digest"),
    seriesTmdbId: integer("series_tmdb_id"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [
    uniqueIndex("uq_media_type_tmdb").on(t.mediaType, t.tmdbId),
    index("idx_media_type_popularity").on(t.mediaType, t.popularity),
    index("idx_media_tier_popularity").on(t.tier, t.popularity),
    index("idx_media_title").on(t.title),
    index("idx_media_well_known").on(t.mediaType, t.voteCount, t.id).where(wellKnown),
  ],
);

export const people = sqliteTable(
  "people",
  {
    id: text("id").primaryKey(),
    tmdbId: integer("tmdb_id").notNull(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    gender: integer("gender"),
    knownForDepartment: text("known_for_department"),
    birthday: text("birthday"),
    deathday: text("deathday"),
    placeOfBirth: text("place_of_birth"),
    biography: text("biography"),
    profilePath: text("profile_path"),
    popularity: real("popularity"),
    imdbId: text("imdb_id"),
    detailsHydratedAt: integer("details_hydrated_at"),
    detailsError: text("details_error"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [
    uniqueIndex("uq_people_tmdb").on(t.tmdbId),
    index("idx_people_popularity").on(t.popularity),
  ],
);

export const castCredits = sqliteTable(
  "cast_credits",
  {
    id: text("id").primaryKey(),
    mediaId: text("media_id")
      .notNull()
      .references(() => media.id, { onDelete: "cascade" }),
    personId: text("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    character: text("character"),
    billingOrder: integer("billing_order"),
    episodeCount: integer("episode_count"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [index("idx_cast_media").on(t.mediaId), index("idx_cast_person").on(t.personId)],
);

export const crewCredits = sqliteTable(
  "crew_credits",
  {
    id: text("id").primaryKey(),
    mediaId: text("media_id")
      .notNull()
      .references(() => media.id, { onDelete: "cascade" }),
    personId: text("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    department: text("department").notNull(),
    job: text("job").notNull(),
    episodeCount: integer("episode_count"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [index("idx_crew_media").on(t.mediaId), index("idx_crew_person").on(t.personId)],
);

// Who stands out in each craft. A weekly job writes it whole from the credits,
// which are too many to rank while a page waits.
export const craftPeople = sqliteTable(
  "craft_people",
  {
    craft: text("craft").notNull(),
    place: integer("place").notNull(),
    personId: text("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    mediaIds: text("media_ids", { mode: "json" }).$type<string[]>().notNull(),
    rankedAt: integer("ranked_at").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.craft, t.place] }),
    index("idx_craft_people_person").on(t.personId),
  ],
);

export const episodes = sqliteTable(
  "episodes",
  {
    id: text("id").primaryKey(),
    mediaId: text("media_id")
      .notNull()
      .references(() => media.id, { onDelete: "cascade" }),
    seasonNumber: integer("season_number").notNull(),
    episodeNumber: integer("episode_number").notNull(),
    name: text("name"),
    runtime: integer("runtime"),
    airDate: text("air_date"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [
    uniqueIndex("uq_episode_media_season_number").on(t.mediaId, t.seasonNumber, t.episodeNumber),
    index("idx_episode_media").on(t.mediaId),
  ],
);

export const genres = sqliteTable(
  "genres",
  {
    id: text("id").primaryKey(),
    tmdbId: integer("tmdb_id").notNull(),
    name: text("name").notNull(),
  },
  (t) => [uniqueIndex("uq_genre_tmdb").on(t.tmdbId)],
);

export const mediaGenres = sqliteTable(
  "media_genres",
  {
    id: text("id").primaryKey(),
    mediaId: text("media_id")
      .notNull()
      .references(() => media.id, { onDelete: "cascade" }),
    genreId: text("genre_id")
      .notNull()
      .references(() => genres.id, { onDelete: "cascade" }),
  },
  (t) => [
    uniqueIndex("uq_media_genre").on(t.mediaId, t.genreId),
    index("idx_media_genre_genre").on(t.genreId),
  ],
);

export const companies = sqliteTable(
  "companies",
  {
    id: text("id").primaryKey(),
    tmdbId: integer("tmdb_id").notNull(),
    kind: text("kind").$type<"company" | "network">().notNull(),
    name: text("name").notNull(),
    logoPath: text("logo_path"),
    originCountry: text("origin_country"),
  },
  (t) => [uniqueIndex("uq_company_kind_tmdb").on(t.kind, t.tmdbId)],
);

export const mediaCompanies = sqliteTable(
  "media_companies",
  {
    id: text("id").primaryKey(),
    mediaId: text("media_id")
      .notNull()
      .references(() => media.id, { onDelete: "cascade" }),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
  },
  (t) => [
    uniqueIndex("uq_media_company").on(t.mediaId, t.companyId),
    index("idx_media_company_company").on(t.companyId),
  ],
);

export const mediaTitles = sqliteTable(
  "media_titles",
  {
    id: text("id").primaryKey(),
    mediaId: text("media_id")
      .notNull()
      .references(() => media.id, { onDelete: "cascade" }),
    languageCode: text("language_code").notNull(),
    title: text("title").notNull(),
  },
  (t) => [uniqueIndex("uq_media_title_lang").on(t.mediaId, t.languageCode)],
);

// The films are stored whole, in release order, because the catalogue does not
// hold every film of a series.
export const filmSeries = sqliteTable("film_series", {
  tmdbId: integer("tmdb_id").primaryKey(),
  name: text("name").notNull(),
  films: text("films", { mode: "json" }).$type<FilmSeriesFilm[]>().notNull(),
});

// Immutable behavior log. Movies store null season/episode. Shows store episode
// identity by [seasonNumber, episodeNumber]. Progress is derived from this log.
// `userId` fields below are logical references to Better Auth `user.id` with no
// DB foreign key. Better Auth owns user-table lifecycle and deletion cleanup.
export const watchEvents = sqliteTable(
  "watch_events",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    mediaId: text("media_id")
      .notNull()
      .references(() => media.id, { onDelete: "cascade" }),
    mediaType: text("media_type").$type<MediaType>().notNull(),
    seasonNumber: integer("season_number"),
    episodeNumber: integer("episode_number"),
    // UTC watch instant, distinct from createdAt (log time). `watchedOn` and
    // `utcOffsetMinutes` are stamped at write time for stable local day/hour.
    // All three are null together for a play whose date is unknown, such as a
    // backfill marked in bulk on another tracker. Dated views skip those plays.
    watchedAt: integer("watched_at"),
    watchedOn: text("watched_on"),
    utcOffsetMinutes: integer("utc_offset_minutes"),
    importId: text("import_id"),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [
    index("idx_watch_user_watched_at").on(t.userId, t.watchedAt),
    index("idx_watch_user_watched_on").on(t.userId, t.watchedOn),
    index("idx_watch_user_media_episode").on(t.userId, t.mediaId, t.seasonNumber, t.episodeNumber),
    index("idx_watch_import").on(t.importId),
  ],
);

export const libraryEntries = sqliteTable(
  "library_entries",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    mediaId: text("media_id")
      .notNull()
      .references(() => media.id, { onDelete: "cascade" }),
    // User-filed status. Displayed status and recency are derived from watch_events.
    filedStatus: text("filed_status").$type<LibraryStatus>().notNull(),
    score100: integer("score100"),
    notes: text("notes"),
    importId: text("import_id"),
    // When the user filed the title as completed. Plays backfilled by that
    // filing are undated, so this is the only dated trace of the finish.
    completedAt: integer("completed_at"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [
    uniqueIndex("uq_library_user_media").on(t.userId, t.mediaId),
    index("idx_library_user_updated").on(t.userId, t.updatedAt),
    index("idx_library_import").on(t.importId),
  ],
);

export const favoriteMedia = sqliteTable(
  "favorite_media",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    mediaId: text("media_id")
      .notNull()
      .references(() => media.id, { onDelete: "cascade" }),
    importId: text("import_id"),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [
    uniqueIndex("uq_favorite_media_user_media").on(t.userId, t.mediaId),
    index("idx_favorite_media_user").on(t.userId),
    index("idx_favorite_media_import").on(t.importId),
  ],
);

export const favoritePeople = sqliteTable(
  "favorite_people",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    personId: text("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [
    uniqueIndex("uq_favorite_people_user_person").on(t.userId, t.personId),
    index("idx_favorite_people_user").on(t.userId),
  ],
);

// One import of a user's history from another tracker. Rows it created in
// watch_events, library_entries and favorite_media carry its id, so undo
// deletes exactly those. `items` holds the staged import items as JSON between
// scan and import. `summary` and `report` are JSON for the import page.
export const imports = sqliteTable(
  "imports",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    source: text("source").$type<ImportSource>().notNull(),
    state: text("state").$type<ImportState>().notNull(),
    items: text("items"),
    summary: text("summary"),
    report: text("report"),
    error: text("error"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [index("idx_imports_user_created").on(t.userId, t.createdAt)],
);

// The latest password reset link per user whose reset email failed to send.
// The site owner reads the link here and passes it on. Better Auth owns the token: a link
// is live while a `verification` row named `reset-password:<token>` exists.
export const passwordResetLinks = sqliteTable("password_reset_links", {
  userId: text("user_id").primaryKey(),
  token: text("token").notNull(),
  url: text("url").notNull(),
  createdAt: integer("created_at").notNull(),
});

// One row per cron batch or admin action that enqueues catalog refreshes, so a
// jump in D1 writes can be traced to what asked for it. The cron has no actor.
export const ingestRuns = sqliteTable(
  "ingest_runs",
  {
    id: text("id").primaryKey(),
    kind: text("kind").$type<IngestRunKind>().notNull(),
    actorId: text("actor_id"),
    count: integer("count").notNull(),
    detail: text("detail"),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("idx_ingest_runs_created").on(t.createdAt)],
);

// How often visitors do a few things, as one total per day and kind of page. It
// must never say who did it or which film it was. The day is YYYY-MM-DD in UTC.
export const usageCounts = sqliteTable(
  "usage_counts",
  {
    day: text("day").notNull(),
    event: text("event").$type<UsageEvent>().notNull(),
    place: text("place").$type<UsagePlace>().notNull(),
    count: integer("count").notNull(),
  },
  (t) => [primaryKey({ columns: [t.day, t.event, t.place] })],
);

// People and shows with something to say about films. The files in db/voices are
// the source: `bun run voices` replaces a voice's rows with its file, so nothing
// else writes these tables or refers to a post by its id.
export const voices = sqliteTable(
  "voices",
  {
    slug: text("slug").primaryKey(),
    name: text("name").notNull(),
    kind: text("kind").$type<VoiceKind>().notNull(),
    about: text("about").notNull(),
    url: text("url").notNull(),
    language: text("language").notNull(),
    // Set when the voice is also on TMDB, which links it to a person page.
    personTmdbId: integer("person_tmdb_id"),
    // Counted when the file loads, so a list of voices reads one row for each.
    postCount: integer("post_count").notNull(),
    titleCount: integer("title_count").notNull(),
    posterPaths: text("poster_paths", { mode: "json" }).$type<string[]>().notNull(),
    hosts: text("hosts", { mode: "json" }).$type<VoicePerson[]>().notNull().default([]),
    // Who came to a show, the best known first.
    guests: text("guests", { mode: "json" }).$type<VoiceGuest[]>().notNull().default([]),
    // The hosts and the guests whom a quote names. A show has far more guests than these.
    speakers: text("speakers", { mode: "json" }).$type<QuotedPerson[]>().notNull().default([]),
    // The ids of the films and shows its people made, the newest first.
    made: text("made", { mode: "json" }).$type<string[]>().notNull().default([]),
  },
  (t) => [uniqueIndex("uq_voices_person").on(t.personTmdbId)],
);

// An episode, a video, an Instagram post or an interview.
export const posts = sqliteTable(
  "posts",
  {
    id: text("id").primaryKey(),
    voiceSlug: text("voice_slug")
      .notNull()
      .references(() => voices.slug, { onDelete: "cascade" }),
    // Newest first.
    position: integer("position").notNull(),
    // Set when the post has a page of its own.
    slug: text("slug"),
    title: text("title").notNull(),
    url: text("url").notNull(),
    durationSeconds: integer("duration_seconds"),
    // Where the voice said it, when that is not its own channel.
    publishedBy: text("published_by"),
    publishedOn: text("published_on"),
    // Who was there, as the show writes it, in pieces that link to them.
    lineup: text("lineup", { mode: "json" }).$type<TextPart[]>().notNull().default([]),
  },
  (t) => [
    uniqueIndex("uq_posts_voice_position").on(t.voiceSlug, t.position),
    uniqueIndex("uq_posts_voice_slug").on(t.voiceSlug, t.slug),
  ],
);

// Who was in a post. The voice holds their names and faces.
export const appearances = sqliteTable(
  "appearances",
  {
    postId: text("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    personTmdbId: integer("person_tmdb_id").notNull(),
    position: integer("position").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.postId, t.personTmdbId] }),
    index("idx_appearances_person").on(t.personTmdbId),
  ],
);

export const mentions = sqliteTable(
  "mentions",
  {
    postId: text("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    mediaId: text("media_id")
      .notNull()
      .references(() => media.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    startsAtSeconds: integer("starts_at_seconds"),
  },
  (t) => [
    primaryKey({ columns: [t.postId, t.mediaId] }),
    index("idx_mentions_media").on(t.mediaId),
  ],
);

// Something said about a title in a post. A title can have several.
export const quotes = sqliteTable(
  "quotes",
  {
    postId: text("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    // Counts over the whole post, in the order the quotes play.
    position: integer("position").notNull(),
    mediaId: text("media_id")
      .notNull()
      .references(() => media.id, { onDelete: "cascade" }),
    context: text("context"),
    // The audio file's name, without its extension.
    clip: text("clip"),
    startsAtSeconds: integer("starts_at_seconds"),
    // A digit for each tenth of a second of the clip.
    loudness: text("loudness"),
    lines: text("lines", { mode: "json" }).$type<QuoteLine[]>().notNull(),
  },
  (t) => [primaryKey({ columns: [t.postId, t.position] }), index("idx_quotes_media").on(t.mediaId)],
);

// Who says a line of a talk file, as an admin heard it. A row waits here until
// its name is in the file and the voice is loaded again. It refers to no row
// above, since a load replaces them.
export const lineNames = sqliteTable(
  "line_names",
  {
    voiceSlug: text("voice_slug").notNull(),
    postSlug: text("post_slug").notNull(),
    clip: text("clip").notNull(),
    // The line's place in the clip.
    line: integer("line").notNull(),
    // What the line said then, so a name never lands on other words.
    text: text("text").notNull(),
    // Null when the admin could not tell.
    speaker: text("speaker"),
    namedAt: integer("named_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.voiceSlug, t.postSlug, t.clip, t.line] })],
);
