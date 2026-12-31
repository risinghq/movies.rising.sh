# Development

Owner: project maintainers.

## Prerequisites

Install [mise](https://mise.jdx.dev), then run `mise install`. It installs the
Bun and Node versions that `mise.toml` pins. `bun install --frozen-lockfile`
installs Vite+ from `bun.lock`, and mise puts `node_modules/.bin` on the path.
The scripts in `package.json` are the project commands. `bun run` lists them.
Vite+ runs behind them.

## Local setup

Local configuration is a single `.env` file. `env.ts` defines these names:

| Variable                 | Required | Use                                                         |
| ------------------------ | -------- | ----------------------------------------------------------- |
| `BETTER_AUTH_SECRET`     | Yes      | Better Auth secret                                          |
| `TMDB_READ_ACCESS_TOKEN` | No       | Remote TMDB search, cache-on-select, and metadata hydration |
| `ADMIN_EMAIL`            | No       | Gives the matching newly created user the `admin` role      |
| `TRAKT_CLIENT_ID`        | No       | Trakt import; the public client ID of the Trakt app         |

Create the required secret, install packages, and start the app:

```sh
echo "BETTER_AUTH_SECRET=$(openssl rand -base64 48)" > .env
bun install --frozen-lockfile
bun run dev
```

The `dev` script first runs `setup`, which executes `bun scripts/setup.ts`.
Setup reads the generated Better Auth schema, applies pending migrations with
`vp exec void db migrate`, and inserts the committed rows from
`db/fixtures/media.json` and `db/voices/` through a temporary SQL file. It does
not need a network connection or a TMDB token. The seed path in `db/seed.ts`
also uses only committed fixtures.

## Checks and tests

```sh
bun run check
bun run fix
```

`check` runs `lint`, `typecheck`, `test`, and `build`, and writes nothing
tracked. `lint` runs `vp lint --deny-warnings` and `vp fmt --check`. `fix`
applies safe lint fixes and formats every file. `test` runs the JavaScript
tests.

`lint`, `fix`, `typecheck`, `test`, and `build` first run `typegen`, which
generates the `.void/*` types without starting Vite. Run it by hand when the
types are missing or stale:

```sh
bun run typegen
```

Markdown, YAML, and JSON are formatted at 80 columns with prose wrapping.

## Database operations

Keep migration, seed, and deploy as separate operations.

```sh
bun run db:migrate
bun run db:seed
bun run db:seed:remote
```

The first two run `vp exec void db migrate` and `vp exec void db seed`.
`db:seed:remote` loads `db/fixtures/media.json` and every voice into the
deployed D1 database. It never overwrites an existing title. Remote migrations
need no script: `void deploy` applies them. Void also provides these direct
operations:

```sh
vp exec void db generate
vp exec void db reset
vp exec void db seed
```

`db generate` creates migration SQL from schema changes. `db reset` drops and
re-applies migrations. `db seed` resets the local database, reapplies
migrations, and runs the default `db/seed.ts` file. Use the local Void CLI
reference at `node_modules/void/docs/reference/cli.md` for flags.

### Voices

`db/voices/<slug>.json` holds what one show or person said about films,
`db/voices/starts/<slug>.json` the seconds a program found for them, and
`db/voices/talk/<slug>/<post>.json` the quotes of one post.
`db/voices/guests/<slug>.json` lists a show's guests with their TMDB ids. The
load stops at a guest whom no post names. After adding or changing a file, load
its voice:

```sh
bun run voices
bun run voices corridor-crew --remote
```

Without a slug it loads every file. `--remote` loads the deployed database, and
a deploy does not do it for you. Anonymous visitors may see the previous version
for up to an hour.

Names given to speakers at `/admin/talk` wait in the database. Write them to the
talk files, commit the diff, then load the voice, which clears them:

```sh
bun run voices:names --remote
bun run voices todopoderosos --remote
```

`ADMIN_EMAIL` only acts when an account is created. To make an existing account
an admin, set its `role`:

```sh
vp exec void db execute --remote "UPDATE user SET role = 'admin' WHERE username = '<name>'"
```

Audio clips and hosts' faces are not in the repository. Upload a folder of them
under the post's address, or under `faces`:

```sh
bun run voices:files todopoderosos/kurosawa-5 ~/clips/kurosawa-5
bun run voices:files todopoderosos/faces ~/faces --remote
```

### Password reset links

A user who forgot their password requests a reset on the sign-in page. The
Worker emails the link from `tracker@rising.sh` through its `SEND_EMAIL`
binding; rising.sh is onboarded for Email Sending on the rising account. Under
`void dev` the email lands in the local inbox whose URL the dev server prints.

Send no test reset to an address that cannot receive mail. Bounces count against
the rising.sh sending domain, which other apps share.

When a send fails, the Worker logs the error and stores the link instead, so the
site owner can pass it on. List the live stored links on the deployed database:

```sh
vp exec void db execute --remote "SELECT u.email, l.url, datetime(v.expiresAt / 1000, 'unixepoch') AS expires FROM password_reset_links l JOIN user u ON u.id = l.user_id JOIN verification v ON v.identifier = 'reset-password:' || l.token WHERE v.expiresAt > unixepoch() * 1000 ORDER BY l.created_at DESC"
```

Send the URL only to the person who owns that email, through a channel you
already trust. A link works once, within 1 hour. A used or expired link drops
out of the list. Drop `--remote` to read the local database.

## Fixture refresh

The committed fixture file is enough for local setup. To refresh it from TMDB,
put `TMDB_READ_ACCESS_TOKEN` in `.env` and run:

```sh
bun run fixtures:fetch
bun run fixtures:trending
```

The first command fetches the configured top-rated and trending movie and show
sets. The second refreshes trending rows while preserving existing items that
are outside the fetched set. Both commands write `db/fixtures/media.json` and
`db/fixtures/meta.json`.

## Deployment

The app runs as the Cloudflare Worker `movies` on the rising account and serves
https://movies.rising.sh. `void.config.ts` names the Worker and its custom
domain. The deploy script runs `vp exec void deploy --platform cloudflare`. It
builds the app, saves a D1 restore point, applies pending migrations, uploads
the Worker, and attaches the domain. It records the D1 database and the queue it
provisions in `void.lock.json`. Commit that file, so later deploys reuse the
same resources.

A deploy replaces every file of `/assets/`, while a tab opened before it still
asks for the old ones when it loads a part later. So a deploy builds with
`build:release`, where [`scripts/keep-releases.ts`](../scripts/keep-releases.ts)
downloads from the live site the files that release used and ships them for
seven more days. `/assets/releases.json` lists them for the next deploy. When
the live site does not answer, the deploy goes on without them.

The Worker runs in `aws:us-east-1`, next to D1, so a request that reaches it
crosses to that region. Void lets Cloudflare serve hashed JS files without the
Worker, but only when every middleware lists the paths it covers. Paths take no
exclusions, so a page missing from such a list would lose its signed-in member
without an error. `patches/void@1.21.1.patch` lifts the check instead, because
no middleware has work to do for a build file. A Void upgrade drops the patch
without an error, so `bun run build` runs `scripts/check-asset-routing.ts`,
which fails when a file of `/assets/` has no `!/assets/...` rule under
`runWorkerFirst`. Carry the patch forward with `bun patch void`.

`bun run build` then runs `scripts/check-share-image.ts`, which asks the built
Worker for a profile's share image. The engines that draw it are WebAssembly,
and a release of them can work in Node and fail in a Worker.

The asset check also fails when the build needs more than Cloudflare takes: 100
rules of 100 characters each. Void writes one rule per file, and none at all
past those limits, so `vite.config.ts` groups the modules pages share. When the
count nears 100, raise `entriesAwareMergeThreshold` there. A higher value also
makes a page load more code it does not use.

```sh
bun run release
```

`release` runs `check`, then `deploy`. A deploy reads three environment
variables:

- `CLOUDFLARE_API_TOKEN`: a token with Workers Scripts, D1, Queues and Workers
  Routes write access, and DNS write on the `rising.sh` zone.
- `CLOUDFLARE_ACCOUNT_ID`: the rising account.
- `CLOUDFLARE_WORKERS_SUBDOMAIN`: `empirical`, the account's workers.dev
  subdomain.

The Worker reads `BETTER_AUTH_SECRET`, which is required, and
`TMDB_READ_ACCESS_TOKEN`, `TRAKT_CLIENT_ID` and `ADMIN_EMAIL`, which are
optional. They are Worker secrets. Run
`vp exec void connect --platform cloudflare` once to save the target, then set
each secret with `vp exec void secret put <NAME>=<value>`.

After the first deploy to an empty database, load the catalog with
`bun run db:seed:remote`.

The CI deployment workflow runs on pushes to `master`. It runs
`bun install --frozen-lockfile`, `check`, and `deploy`. The token and account ID
come from the `risinghq` organization secrets `CLOUDFLARE_API_TOKEN` and
`CLOUDFLARE_ACCOUNT_ID`. Do not add repository copies, because a repository
secret overrides the organization secret. Do not put credentials in this
repository.

## Local queues and crons

Queue messages are processed by the local Void runtime. Scheduled jobs do not
fire automatically during local development. Trigger the scheduled endpoint with
a `POST` request to:

```text
/__void/scheduled
```

The reconcile job enqueues at most 50 due media rows per run and is scheduled
every 15 minutes in `crons/reconcile.ts`.

## Inspecting local data

`vp dev` and the Void CLI use the same Miniflare D1 database. Inspect it under:

```text
.void/v3/d1/miniflare-D1DatabaseObject/*.sqlite
```

Stop a process listening on the default development port with:

```sh
fuser -k 5173/tcp
```

Use `python3` to query the SQLite file. The `sqlite3` CLI binary hangs in this
environment.
