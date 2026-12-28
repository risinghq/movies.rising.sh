// Adds the files of recent releases to a finished build, and the list the next
// release reads. A deploy replaces every file, but a page opened before it still
// asks for the old ones. Runs after the build, so Void writes no asset rule for
// an old file: the Worker serves it.
//   bun scripts/keep-releases.ts https://movies.rising.sh
import { readdirSync, writeFileSync } from "node:fs";

const FILES = ".cloudflare/output/v1/workers/default/assets/assets";
const LIST = "releases.json";
const KEEP_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;
const PARALLEL_DOWNLOADS = 8;
const TIMEOUT_MS = 20_000;

type Releases = {
  current: string[];
  /** When a later release replaced each file, in milliseconds. */
  replaced: Record<string, number>;
};

const NONE: Releases = { current: [], replaced: {} };

const isFileName = (name: string) => /^[\w~-][\w.~-]*$/.test(name);

async function read(site: string, name: string): Promise<Response | null> {
  const response = await fetch(`${site}/assets/${name}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${name} answered ${response.status}`);
  return response;
}

async function liveReleases(site: string): Promise<Releases> {
  const response = await read(site, LIST);
  return response ? ((await response.json()) as Releases) : NONE;
}

/** The old files to carry along, with the time each was replaced. */
function filesToKeep(live: Releases, built: ReadonlySet<string>, now: number): [string, number][] {
  const replacedNow = live.current.map((name): [string, number] => [name, now]);

  return [...Object.entries(live.replaced), ...replacedNow].filter(
    ([name, replacedAt]) =>
      isFileName(name) && !built.has(name) && now - replacedAt < KEEP_DAYS * DAY_MS,
  );
}

async function download(site: string, name: string): Promise<boolean> {
  const response = await read(site, name);
  if (!response) return false;
  writeFileSync(`${FILES}/${name}`, new Uint8Array(await response.arrayBuffer()));
  return true;
}

async function keepReleases(site: string, built: ReadonlySet<string>): Promise<[string, number][]> {
  const wanted = filesToKeep(await liveReleases(site), built, Date.now());
  const kept: [string, number][] = [];

  for (let start = 0; start < wanted.length; start += PARALLEL_DOWNLOADS) {
    const batch = wanted.slice(start, start + PARALLEL_DOWNLOADS);
    const arrived = await Promise.all(batch.map(([name]) => download(site, name)));
    kept.push(...batch.filter((_, index) => arrived[index]));
  }

  return kept;
}

const [site] = process.argv.slice(2);
if (!site) throw new Error("usage: keep-releases.ts <address of the live site>");

const built = new Set(readdirSync(FILES).filter((name) => name !== LIST));

// A site that is down must not stop the deploy that repairs it.
const kept = await keepReleases(site, built).catch((error: unknown) => {
  console.warn(`Older files are left out: ${String(error)}`);
  return [];
});

const releases: Releases = { current: [...built], replaced: Object.fromEntries(kept) };
writeFileSync(`${FILES}/${LIST}`, JSON.stringify(releases));
console.log(`Kept ${kept.length} files of older releases beside ${built.size} new ones.`);
