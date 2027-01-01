# Architecture

Owner: project maintainers.

tracker is a Vite+ and Vue application running on Void with a D1 database. A
page loader or API route is the boundary for request data. It calls a service or
read model, which calls domain modules and integrations. The UI renders the
returned view model.

## Code map

| Path                                     | Owns                                                                             |
| ---------------------------------------- | -------------------------------------------------------------------------------- |
| `routes/`                                | API route parsing, validation, service calls, and response shapes                |
| `pages/`                                 | Page loaders and page views                                                      |
| `middleware/`                            | Per-request user and role context, and what the edge may keep                    |
| `scripts/`                               | Development tooling and setup, not application runtime                           |
| `crons/`                                 | Thin scheduled triggers that call services                                       |
| `queues/`                                | Thin queue consumers that call services                                          |
| `db/`                                    | Schema, migrations, seed, and fixtures                                           |
| `src/domain/`                            | Business rules and database operations                                           |
| `src/db/`                                | Persistence kernel, with no business logic, and the Better Auth schema re-export |
| `src/read-models/`                       | Page view models and profile-visibility access rules                             |
| `src/services/`                          | Cross-boundary orchestration                                                     |
| `src/integrations/`                      | External provider calls and mapping                                              |
| `src/components/` and `src/composables/` | UI parts and client-side behavior                                                |
| `src/islands/`                           | The components that run in the browser                                           |
| `src/pages-runtime/`                     | Renders a page to HTML and starts its islands                                    |
| `src/shell/`                             | The header and shortcuts of every page, in plain TypeScript                      |
| `src/og/`                                | Link preview images: card element trees and the PNG renderer                     |
| `src/styles/`                            | Theme tokens, base element styles, and fonts                                     |
| `src/shared/`                            | Isomorphic code safe in any bundle                                               |
| `src/types/`                             | Ambient type augmentation and module declarations                                |
| `src/result.ts`                          | Shared `Result` type and the `attempt` wrapper for throwing async boundaries     |

`src/shared/` must not import `void/db`, Drizzle, or domain modules. Domain and
integration modules do not import framework request or response objects.
Integrations do not write directly to the database.

Server-side failures and warnings are logged through `void/log` (`logger.error`,
`logger.warn`, or `logger.info`) or `console.*`. Boundary failures are not
silently swallowed.

## Request flow

Routes parse and validate input, call a domain or service function, and shape
the response. Domain modules own business rules and database operations.
Services compose multiple boundaries. Read models compose domain queries for a
page and enforce profile visibility. Page loaders use those results to render
Vue views.

The `@/*` alias points to `src/` in both `tsconfig.json` and `vite.config.ts`.
Use it for cross-directory imports such as `@/domain/user`; use relative imports
only for siblings inside `src/`. `db/` may use `./fixtures`, and
`scripts/fetch-metadata.ts` may import fixture types from
`../db/fixtures/types`. `src/db/auth-schema.ts` is the exception because it
re-exports `../../.void/better-auth-schema`. Use Void's `@schema` alias for
`db/schema.ts`.

Keep the two alias definitions in sync. Manage the generated `files` and `paths`
entries with `vp exec void init --tsconfig`; hand-edit only the application's
`@/*` entry.

## Pages and islands

A page is plain HTML. Only the parts that react run in the browser, each as an
island on Vue Vapor. [`vapor-pages.ts`](../vapor-pages.ts) puts
[`src/pages-runtime/`](../src/pages-runtime) in the place of Void's renderer and
browser entry, and the build fails when a new Void writes its renderer in
another way. It also puts the styles of every component in the page's own
stylesheets, so a page looks right before any script runs.

Put a component that listens, or that changes after it renders, in
`src/islands/`, and render it with `Island`:

```vue
<Island :of="TitleTracker" wake="touch" :media-id="media.id" />
```

`wake` says when its code runs:

| Value   | The island starts                                          |
| ------- | ---------------------------------------------------------- |
| `touch` | When a pointer, a finger or focus reaches it. The default. |
| `load`  | With the page, for a part that changes without a touch.    |
| `call`  | In idle time, or when `openIsland(name)` asks for it first |

`call` is for a part that a key or another part opens, as the search palette: no
pointer reaches it beforehand to start it early.

A press on a sleeping island is held until it runs, then pressed again. The code
of sleeping islands is fetched while the browser is idle.

- Props travel as JSON at the end of the document, so they hold data only: no
  listeners and no slots. Send the fields the island reads, not the whole row.
- An island cannot hold another. Import that component instead.
- Islands with the same `group` start together, for parts that show the same
  state. The header of a title and its episodes share one tracker this way.
- A link is a document load, except between the tabs of a title. The speculation
  rules in [`render.ts`](../src/pages-runtime/render.ts) open the page ahead
  while the pointer rests on its link, so a `GET` page must change nothing.
  Leave out the address of one that does. `data-open-now` on a link opens its
  page at once: keep it for the one page a visitor goes to next.
- The tabs of a title share all but their panel, so
  [`tabs.ts`](../src/pages-runtime/tabs.ts) changes only the `data-tab-panel`
  and keeps the header and its state. Each tab is still a page of its own: after
  a failed request or a new release, or in a browser without the Navigation API,
  it loads whole. Render a tab with `TitlePage`, and mark a link to one with
  `data-tab`, which keeps the browser from also opening it ahead.
- What every page shares, the header menu and the shortcuts, is plain TypeScript
  in `src/shell/`.
- Rows and cards of a long list carry `content-visibility: auto` with the height
  they usually have. Correct that height when their design changes, or the
  scrollbar jumps.

## Edge cache

Cloudflare keeps responses near the visitor and answers before the Worker runs.
A response without a policy would be kept for two hours and shown to anyone, so
[`middleware/00.edge-policy.ts`](../middleware/00.edge-policy.ts) gives every
response one. [`src/shared/edge-policy.ts`](../src/shared/edge-policy.ts) holds
the rules:

- A guest page is kept for an hour and refreshed behind the visitor for a day.
  The list names each one. Add a page only when its loader reads nothing of the
  user.
- A request with a cookie never gets the kept copy.
- A route that sends `Cache-Control: public` keeps its own policy.
- Nothing else is kept.

A deploy empties this cache.

A member skips it, so a loader wraps a read that is the same for everyone in
`sharedRead` from [`src/shared/edge-cache.ts`](../src/shared/edge-cache.ts). It
keeps the result for an hour under a key that names the build, because the cache
the Worker writes to survives a deploy.

## Identity and user data

Better Auth owns the `user` table. There is no application `users` table. The
username plugin and user additional fields carry `username`, `role`,
`ratingSystem`, `timeZone`, `visibility`, `avatarEmoji`, and `avatarColor`. Read
these values through `src/domain/user.ts`; user-settable writes go through the
auth client.

`user.role` is an additional field with `input: false`. The create hook in
`auth.ts` assigns `admin` when the new user's email matches `ADMIN_EMAIL`; all
other users receive `member`. The auth client cannot set the role. Anonymous,
member, and admin are the application roles exposed by `src/domain/user.ts` and
`middleware/01.auth-role.ts`.

The sign-in page's "forgot password?" form calls Better Auth's
`requestPasswordReset`. Its `sendResetPassword` hook in `auth.ts` calls
`deliverResetLink` in `src/domain/password-reset.ts`, which emails the link with
`sendEmail` from `void/email`. The Worker's `SEND_EMAIL` binding is authored in
`void.config.ts`; `email.from` stays unset so the deploy skips Void's email
setup, whose API checks need a token scope the CI token lacks. When the send
fails, the link is stored in `password_reset_links`, one row per user, and the
site owner passes it on (see
[Development](development.md#password-reset-links)). The link lands on
`/reset-password`, which calls `resetPassword` and revokes the user's sessions.
Better Auth owns the token: it lasts 1 hour and is single-use, and a link is
live only while its `verification` row exists.

A signed-in user can add passkeys in settings and then sign in without a
password. The Better Auth passkey plugin stores them in the `passkey` table. Its
relying-party ID and origin come from the request origin, because Void sets
Better Auth's `baseURL` per request, so the same config serves localhost and
movies.rising.sh. A passkey is bound to the host that registered it. The `auth`
export of `void/client` carries no plugins, so passkey actions import the client
in `src/auth-client.ts`, which adds `passkeyClient()`. Other auth calls keep
`void/client`.

The database has catalog tables for media, people, credits, genres, companies,
localized titles, and episodes. User data is in `library_entries`,
`watch_events`, `favorite_media`, and `favorite_people` in `db/schema.ts`. Watch
events are an immutable log. Displayed library status and recency are derived
from that log and the user-filed status. Movies use a null episode identity;
shows use season and episode identity.

An undated play has null `watchedAt`, `watchedOn`, and `utcOffsetMinutes`. It
comes from an import whose source recorded a bulk "mark as watched" rather than
a real viewing. Views keyed by date (diary, heatmap, year pages) skip undated
plays; totals and progress count them.

Seed data uses committed local fixtures and never needs network access.

## TMDB boundary

Application runtime code has one TMDB client at
[`src/integrations/tmdb/client.ts`](../src/integrations/tmdb/client.ts). Its
base URL is `TMDB_BASE`; only `TMDB_READ_ACCESS_TOKEN` comes from `void/env`.
The fixture tool at [`scripts/fetch-metadata.ts`](../scripts/fetch-metadata.ts)
is the one development-tooling exception and has its own `fetch`.

The integration is an anti-corruption boundary. The parser at
`src/integrations/tmdb/parse.ts` and the TMDB mapper modules own
upstream-to-domain mapping. Valibot projection schemas map or reject upstream
data. `looseArray` keeps valid rows and drops invalid rows; required fields
reject a row. The domain never receives invalid TMDB rows. The detail, person,
search, and season adapters live under `src/integrations/tmdb/`.

## Hydration

Hydration freshness is derived from each track's `*HydratedAt` timestamp and
`*Error` string. It is not a stored enum. The possible states are stub, fresh,
stale, and failed. The rules are implemented in
[`src/domain/hydration.ts`](../src/domain/hydration.ts).

Media hydration has two tiers:

1. Tier 1 runs from the media loader when it sees a bare stub. It writes detail
   scalars, full crew, full movie cast, and TV cast capped to the top 100 credit
   rows by episode count. The cap is `TV_CAST_LIMIT` in
   `src/integrations/tmdb/media-detail.ts`. TMDB `aggregate_credits` lists one
   row per character, not per person, so the cap counts credit rows.
2. Tier 2 fans out season episode runtime work through
   `queues/media-hydration.ts`.

A film that belongs to a TMDB collection takes one more request in tier 1, for
the films of that collection in release order. They are one `film_series` row,
written only when TMDB changed it, and `media.series_tmdb_id` links each stored
film to it. If that request fails, the film keeps the series it had
(`src/services/media-hydration.ts`).

Media loaders block only on a bare stub. The queue handles background hydration.
[`crons/reconcile.ts`](../crons/reconcile.ts) runs every 15 minutes and enqueues
a bounded stale, failed, or unhydrated backlog. Refreshing is not done per page
view. Each run takes at most `RECONCILE_BATCH` titles ordered by popularity.

D1 bills every row written, indexes included, and crawlers follow every link, so
background writes are bounded by who asked for the title. `media.tier` is
`indexed` or `known`:

- A signed-in viewer, a library import or a cache-on-select makes a title
  `indexed`. Only `indexed` titles are refreshed by the cron.
- A `known` title keeps the data it holds and is never refreshed in the
  background. A signed-in view promotes it.
- An anonymous view reads stored rows only. It never adds a title, hydrates a
  stub or promotes a tier (`loadMedia` takes `canIngest`).

[`public/robots.txt`](../public/robots.txt) keeps search crawlers allowed and
opts out of AI training: `Content-Signal: search=yes, ai-train=no`, and the
training crawlers that read the whole catalog are disallowed by name. Each view
is a different page, so the edge cache cannot answer them. Googlebot and Bingbot
are separate user agents, so the opt-out does not touch search. `robots.txt` is
voluntary. Add an edge block only if a crawler ignores it.

The admin page at `/admin` is the one place a title is indexed by hand. Every
page under it, and `/api/admin/*`, answers 401 to a guest and 404 to a user
without the `admin` role. It shows tier counts, how many indexed titles are due
and the age of the oldest, and the last 20 `ingest_runs`. Each run is a cron
batch that queued titles, or an admin action with its actor
(`src/services/catalog-admin.ts`). A jump in D1 writes traces to a row there.

The same page shows how often visitors played a quote, heard it to its end, and
added a film after hearing one on the same page. `usage_counts` holds one total
per day, event and kind of page. It never holds the visitor, the address or the
film. The player and the tracking code send each count to `/api/usage`
(`src/composables/usageCounts.ts`), which takes only requests from our own
pages. The endpoint is open, so read the totals as a trend.

Media operations return a `HydrationOutcome` and do not throw into a loader.
TMDB fetch failures are recorded in `*Error` columns. A failed `runBatch`
persistence write returns `persistence_failed` without recording a new failure,
so the row keeps its previous freshness state. A missing media row is treated as
a skipped queue message.

Person pages are the exception. `src/services/person-hydration.ts` calls TMDB on
every view because filmography is not persisted. It persists only bio scalars. A
TMDB failure is recorded durably, logging instead of throwing if that recording
fails. A failed bio write is logged. The loader receives a `PersonView` with an
empty filmography on failure rather than an outcome. Search links to people that
no credit has stored yet: `loadPerson` stores a person from TMDB when the id
that ends the slug names someone whose own slug matches.

## Voices

A voice is a show or a person with something to say about films. A voice has
posts, such as episodes, videos or interviews. A post mentions titles, each with
an optional start time, and holds quotes about them. A post belongs to the voice
that speaks; `publishedBy` names the channel when that is someone else's. A
voice with a `personTmdbId` is also on TMDB, and its page and the person page
link to each other.

A show can list in `made` the films its hosts wrote or directed. Its page shows
them, and they do not count as titles the show talks about.

A show can name its hosts and its guests. Each has a TMDB id, so their name
links to their person page. A host's page links back to the show, and a guest's
page also lists the posts they are in.

A post says who is in it as plain text, such as "Sam and guest Ed Lee". The
loader finds the people in that text by name or by an alias of the show's. It
stores the text with its links in `posts.lineup` and one row per person in
`appearances`. A first name in front of another surname is someone else. A guest
without a certain match on TMDB is left out of the guests file and stays plain
text.

A post with quotes to hear has a page at `/voices/<voice>/<post>`, whose address
comes from the post's title. `postPages` gives every post of a voice one. A
quote there has an audio clip and the lines heard in it, in spoken order. A line
names its speaker by slug: every host has one, and so does a guest who is
quoted. The main lines are what the quote is about; the rest is what others say
around them. A line whose speaker is unknown has no host, and the page shows it
without a name.

An admin names those speakers by ear at `/admin/talk`, or marks a line `unclear`
when listening does not tell. [`nameLine`](../src/domain/voices/line-names.ts)
puts the name in the quote, so the page shows it at once, and in `line_names`,
where it waits to be written to the talk file. The files stay the source: a load
stops while a voice has a name that its files lack.

The guest's home page and the first page of a show that is quoted open with
opinions: a film and what one post said about it, taken in turn from the newest
posts that hold quotes. [`loadOpinions`](../src/read-models/opinions.ts) picks
them, and [`OpinionReel`](../src/islands/OpinionReel.vue) shows one at a time on
a still of the film. On the show's own page
[`VoiceOpening`](../src/components/voices/VoiceOpening.vue) lays the name of the
show and its hosts on the same still. The part that lies on the still has
`data-ground="dark"`, which gives it the dark colours in both themes.

`/explore` is an index: the shows, then a few people's favorite films, then the
crafts, then a few studios. It repeats nothing that a show's own page holds.
Each of them is a [`StillTile`](../src/components/media/StillTile.vue), words on
a still of a film. [`loadShowTiles`](../src/read-models/show-tiles.ts) reads the
shows, for the guest's home page too. A show with post pages lists its posts as
rows that open the post's page.

`/picks` lists the actors and directors who chose films of their own, the newest
list first. Each is a voice of kind `person` with itself in `hosts`, which gives
it a face. A list by someone who does not make films has no `hosts`, so it stays
out. [`loadPickTiles`](../src/read-models/pick-tiles.ts) reads them.

`/studios` lists the studios whose work can be recognized. The words on each and
the three titles that show it are written by hand in
[`studios.ts`](../src/shared/studios.ts), since TMDB has no text about a
company. They open the studio's company page too. A studio that releases every
kind of film, such as Warner, stays out.

A show's guests are on its own page, the best known first. That order and the
few words on each guest's work (`knownFor`) are written by hand in
`db/voices/guests/`, since episodes, votes and views all put the wrong people
first. A craft's page shows the guests who do that craft.

A film's page shows the quotes that have audio from the post that quotes it
most, and the other films of that post.
[`loadFilmTalk`](../src/read-models/film-talk.ts) picks them. Every other
mention is on the talk tab.

Each file in `db/voices/` holds one voice and is the source of its rows. The
quotes of a post with a page are in `db/voices/talk/<voice>/<post>.json`. The
second at which each film comes up in a post is with its mention when a person
wrote it down, and in `db/voices/starts/<voice>.json` when a program read it
from the video. [`scripts/voice-file.ts`](../scripts/voice-file.ts) defines the
formats. Loading a voice replaces every row it has, so post ids do not survive a
load and only `mentions` and `quotes`, which are replaced with them, may refer
to one. A title the catalogue lacks is stored with the `known` tier, which is
never refreshed in the background. A title in a talk file joins the `indexed`
tier, so the refresh job fetches the summary its post's page shows. The voice
row carries its counts and cover posters, so no page counts mentions.

A host's face is a path on TMDB, which starts with a slash, or the name of a
file of ours. Clips and our own faces are in the `STORAGE` bucket under
`voices/<voice>/<post or faces>/`, and
[`routes/voice-files/`](../routes/voice-files/[voice]/[folder]/[file].ts) serves
them. [`useClipPlayer`](../src/composables/useClipPlayer.ts) plays every clip
through one audio element, so starting one stops the other.
[`useQuoteSequence`](../src/composables/useQuoteSequence.ts) plays the quotes of
one film in a row, in the order of the talk file. The talk tab shows them as a
[`Conversation`](../src/islands/Conversation.vue) to read, where each turn can
start the clip. The other pages show one quote at a time on a `QuoteStage`. On a
phone both open `ListeningRoom` over the page.

Each word of a line has the second of the clip at which it starts, so the page
can colour it as it is said. A clip's `loudness` is a row of digits, one for
each tenth of a second, which moves the ring around the speaker's face. Reading
both from the row keeps the audio out of the page until someone presses play.

A title counts as seen when it has a play or its filed status is completed. An
episode is ready when every title it mentions is seen.

## Persistence kernel

In application runtime code under `src/`, every bulk insert and every user-sized
`inArray` goes through `insertChunks`, `selectByIds`, or `runBatch` in
[`src/db/kernel.ts`](../src/db/kernel.ts). Chunk size is derived from the
bound-column count of the row, so adding a column cannot silently breach the D1
parameter cap. `runBatch` uses one atomic `db.batch()` to commit data and its
freshness marker together. No bulk write in `src/` bypasses the kernel. The
exception is `db/seed.ts`, which bulk-inserts catalog fixtures with a plain
`insert`.

List DTOs carry stable IDs or keys. Templates do not key reorderable,
insertable, or deletable lists by index. The seven-day heatmap week in
`src/components/profile/ProfileActivityHeatmap.vue` is a fixed-length static row
and may key by index.

The D1 limits used by the kernel are 100 bound parameters per statement, 100 KB
per statement, and 2 MB per row. The 30-second limit applies to a whole
`db.batch()` call. There is no documented per-batch statement-count cap.
`BatchItem` comes from `drizzle-orm/batch`. Bound parameters are the keys passed
to `.values({})`; omitted keys become literals, while a passed `null` is still
bound. `db.batch()` is one atomic transaction.

## Export

`GET /api/user/export` sends a member everything they recorded as one JSON file.
[`src/read-models/library-export.ts`](../src/read-models/library-export.ts)
builds it: each title that was filed, watched or favorited, with its TMDB and
IMDb ids, score, note and every play, undated ones included. Raise `version`
when a field changes its name or meaning.

## Imports

An import moves another tracker's data into one user's library. It runs in four
stages:

1. A reader under `src/domain/import/` (`trakt.ts`, `tmdb.ts`, `anilist.ts`)
   turns a source's export into `ImportItem`s: plays, ratings, planned titles,
   favorites, and dropped titles. It reports what it cannot map, such as episode
   ratings, as skipped.
2. `stageImport` in [`src/services/import.ts`](../src/services/import.ts) stores
   the items and a summary in an `imports` row in state `scanned`. The summary
   lists batch days: days with so many plays that they were bulk marks, not
   viewings (`batches.ts`).
3. `startImport` applies the user's Review choice. Plays on the batch days the
   user picked become undated plays. The row moves to `importing` and one
   message goes to `queues/imports.ts`.
4. `runImport` runs in the consumer. It stubs titles the catalog lacks, plans
   the writes against the user's current library (`plan.ts`), writes in
   `runBatch` groups, enqueues hydration for the new stubs, and moves the row to
   `done`.

The states are `scanned`, `importing`, `done`, `failed`, and `undone`.
`moveImport` changes state only from the expected one, so two requests cannot
start or undo the same import. Discard deletes a `scanned` row, since nothing
was written for it.

The plan never overwrites the user's own data. A play already logged at the same
instant is a duplicate. A score or status the user set stays; the import fills
only empty fields and raises a planned entry to the imported status. `runImport`
is safe to retry: a second run plans against the rows the first one wrote and
adds only what is missing. The report keeps the first run's counts.

Rows the import creates carry its `importId`. Undo deletes those plays and
favorites, and deletes the import's entries unless the user has since logged a
play for the title. Values the import filled into an existing entry stay. A
`failed` import can be undone too, because the consumer may have written some
batches before its last attempt failed.

The `/import` page (`pages/import/`) shows the state of the import named by
`?id=`: Review and Discard for `scanned`, a polling progress view for
`importing`, the report and Undo for `done`, and Undo for `failed`. Without
`?id=` it shows the sources and past imports. `src/composables/useImportApi.ts`
calls the routes and keeps a source's pending handshake in `sessionStorage`
across the source's approval page.

The stored items are capped at 1.9 MB, under the D1 2 MB value limit; that is
about 15,000 plays.

TMDB connects through its v4 user approval
([`src/services/import-tmdb.ts`](../src/services/import-tmdb.ts)). The connect
route returns TMDB's approval URL and a request token; the client keeps the
token across the approval page and posts it to the scan route. The token grants
nothing without the server's read token. The scan exchanges it for a user access
token, reads the account's rated, watchlist and favorite lists, revokes the
access token, and stages the result. No user token is stored. TMDB keeps no
watch history, so a TMDB import holds ratings and lists only. The scan runs in
one request and reads at most `MAX_PAGES` (500) list pages, well under the paid
Workers plan's 10,000 subrequests per request; a list it cut short is reported
as skipped.

Trakt connects through OAuth with PKCE
([`src/services/import-trakt.ts`](../src/services/import-trakt.ts)). The Trakt
app is public: it has a client ID (`TRAKT_CLIENT_ID`) and no secret. The connect
route returns Trakt's authorize URL, a state, and a code verifier; the client
keeps the state and verifier across Trakt's page and checks the state when Trakt
returns to `/import/trakt/callback`. The scan route takes the code and verifier,
exchanges them for an access token, reads history, ratings, watchlist, favorites
and dropped shows, revokes the token, and stages the result. No user token is
stored. The scan reads at most `MAX_PAGES` (200) pages of 250 rows; a list it
cut short is reported as skipped. The redirect URI must be registered on the
Trakt app, so a new origin needs a new entry there.

AniList needs no access grant
([`src/services/import-anilist.ts`](../src/services/import-anilist.ts)). The
browser reads the user's public anime list and favourites by username through
AniList's GraphQL API (`src/integrations/anilist/client.ts`), because AniList
answers requests from Cloudflare Workers with 403 and answers any origin's
browser request. A private list and an unknown name both answer 404, which the
client reports as `unknown_user`. AniList allows 30 requests a minute while
degraded, so the client makes at most `MAX_REQUESTS` (12), which read 6,000
entries; a list it cut short is reported as skipped. The scan route validates
the list and caps it at what those requests read. AniList ids map to TMDB
through Fribb's anime-lists mapping, which the Worker keeps in the edge cache
for a day. Each AniList entry is one season or cour: the mapping gives its TMDB
season and episode offset. About a hundred long shows map without a season,
because AniList numbers their episodes from 1 to the end; the scan reads their
TMDB season sizes and splits the absolute numbers over them. AniList keeps no
episode dates, so episode plays arrive undated and a finished movie is dated by
its completion day. The library rates whole titles, so a show gets the mean of
its seasons' nonzero scores.

## Queues, crons, and views

Queues are `defineQueue<T>` modules under `queues/`. Void's `maxRetries` default
is 3, so a consumer that retries to another number exports that number as
`maxRetries`; this consumer exports 5 in `queues/media-hydration.ts`.
`queues/imports.ts` exports 3 because Void requires a literal; after the last
attempt it marks the import failed.

Crons are `defineScheduled` modules under `crons/` with an exported `cron`
expression. Local development does not auto-fire them. Trigger the scheduled
endpoint with `POST /__void/scheduled` when testing a cron locally.

The craft pages read the `craft_people` table, never the credits. The crafts are
in `src/shared/crafts.ts`, each with its TMDB jobs and the film that stands for
it. They are in three groups: the people who do the work by hand, those who run
a crew, and those who decide how the film looks and sounds. The first group
leads, because the credits put supervisors ahead of the performers and artists
whose work is in the shot. After a craft is added, its page lists nobody until
the next ranking. `crons/crafts.ts` asks four times an hour, and the ranking
runs when a week has passed: it reads the credits of every film with 2,000 votes
or more, which is too much work for a page request. The partial index
`idx_media_well_known` finds those films without a scan of all titles. The job
reads the credits a few films at a time, rests after each read and ranks in the
Worker, because D1 refuses work when it did too much in the last 10 seconds.

The title page reads public episode data and per-user watch marks separately.
The show view carries a per-season episode count, the episodes of the first
season, and the watched keys. The page loads another season's episodes from
`/api/media/episodes` when the viewer opens it, and keeps loaded seasons across
show-view refreshes. The crew page lists the first 12 credits of each
department; `?department=` lists one department in full.

Profile reads go through `src/read-models/viewable-profile.ts`, so a private
profile is visible only to its owner. `profilePage` formats the displayed
average score in the viewer's own rating system (the default system for an
anonymous viewer) and never reads the profile owner's settings, so
`ProfileCardModel` has no rating system field and a public profile reveals
nothing about the owner's choice. The diary on a public profile holds days and
never times of day.

A public profile's link preview is drawn by `routes/og/u/[username].ts`.
`src/og/profile-card.ts` builds the card as a satori element tree from the same
`ProfileCardModel`, rendered for an anonymous viewer, and `src/og/render.ts`
turns it into a PNG with satori and resvg. The page's `og:image` carries `?v=`,
a hash of the drawn fields, so the edge cache keeps each image for a day without
serving a stale card. Both engines are imported as `.wasm` modules, because
Workers cannot compile WebAssembly at runtime.

## Client state

The search page loader renders results on the server for `/search?q=...`. The
`SearchResults` island then re-runs the search as the query changes through
[`useMediaSearch`](../src/composables/useMediaSearch.ts). One TMDB
`/search/multi` call returns titles and people; the page previews four people
above the titles and the palette lists three between catalog hits and TMDB
titles.

[`useUrlState`](../src/composables/useUrlState.ts) mirrors string refs to the
query string with `history.replaceState`, and the server reads them when the
page opens, so a refresh or a shared link restores the filters and sort. A value
equal to its declared default is omitted from the URL.

A choice that outlives a visit but does not belong in the URL, such as the
library layout, is a cookie from
[`view-choices.ts`](../src/shared/view-choices.ts). The loader reads it with
`readChoice` and the island keeps it with
[`useViewChoice`](../src/composables/useViewChoice.ts), so the first paint is
already right. Do not read such a choice from `localStorage` in a component: the
server cannot see it, and the page changes in front of the visitor. A request
with a cookie skips the edge cache, so give the cookie the path of the pages
that read it.

`useTracking` reports failures and `useResultAction` reports every outcome with
the kit's `toast`; a success from `useResultAction` offers an undo. Both call
[`notify`](../src/composables/notify.ts), which loads the toasts and the region
that shows them with the first message. An error stays until it is dismissed,
and every other toast leaves after five seconds.

## Shared parts

Buttons, text fields, toasts and the shortcuts window are Vue components of
[`@risinghq/ui`](https://ui.rising.sh). [`kit.css`](../src/styles/kit.css) gives
them this site's colours and shapes. Islands use the kit's Vapor builds,
`@risinghq/ui/vapor/*`. `ButtonLink` draws the kit's button on a plain link.
Parts with a shape only this site has, such as posters and the player, live in
`src/components`.

The styles sit in the kit's cascade layers: this site's resets and UnoCSS's in
`rising-base`, the kit's parts above them, and utilities outside any layer, so a
utility class on a kit component wins. A reset in a layer of another name would
win over the kit on a page that loads the kit's sheet first. The colour scheme
is `data-scheme` on the root element, because `data-theme` names the kit's own
themes.
