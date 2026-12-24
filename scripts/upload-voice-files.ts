// Puts a folder's clips and faces in storage, under voices/<voice>/<folder>:
//   bun run voices:files todopoderosos/kurosawa-5 ~/clips/kurosawa-5
//   bun run voices:files todopoderosos/faces ~/faces --remote
// `--remote` fills the deployed bucket instead of the local one.
import { execFile } from "node:child_process";
import { readdirSync } from "node:fs";
import { extname, join } from "node:path";
import { promisify } from "node:util";

const BUCKET = "movies-files";
const LOCAL_STATE = ".void";
const PARALLEL_UPLOADS = 6;
const CONTENT_TYPES: Record<string, string> = { ".m4a": "audio/mp4", ".jpg": "image/jpeg" };

const execute = promisify(execFile);

async function upload(path: string, key: string, target: readonly string[]) {
  const contentType = CONTENT_TYPES[extname(path)];
  await execute("vp", [
    ...["exec", "wrangler", "r2", "object", "put", `${BUCKET}/${key}`],
    ...["--file", path, "--content-type", contentType, ...target],
  ]);
}

const [destination, directory] = process.argv.slice(2).filter((arg) => arg !== "--remote");
if (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(destination ?? "") || !directory) {
  throw new Error("usage: voices:files <voice>/<post or faces> <directory> [--remote]");
}
const remote = process.argv.includes("--remote");
const target = remote ? ["--remote"] : ["--local", "--persist-to", LOCAL_STATE];
const files = readdirSync(directory).filter((name) => extname(name) in CONTENT_TYPES);

// Local storage is one SQLite file, which takes one writer at a time.
const parallel = remote ? PARALLEL_UPLOADS : 1;
for (let start = 0; start < files.length; start += parallel) {
  await Promise.all(
    files
      .slice(start, start + parallel)
      .map((name) => upload(join(directory, name), `voices/${destination}/${name}`, target)),
  );
}
console.log(`✓ uploaded ${files.length} files to ${destination}`);
