// Fails when the build routes a hashed file through the Worker. patches/void@*.patch
// keeps them out, and bun drops that patch without an error when Void's version
// changes, so only the built config shows whether it still applies.
import { readdirSync, readFileSync } from "node:fs";

const WORKER = ".cloudflare/output/v1/workers/default";
const CONFIG = `${WORKER}/worker.config.json`;

type WorkerConfig = { assets?: { runWorkerFirst?: boolean | string[] } };

const { assets } = JSON.parse(readFileSync(CONFIG, "utf8")) as WorkerConfig;
const rules = Array.isArray(assets?.runWorkerFirst) ? assets.runWorkerFirst : [];

const files = readdirSync(`${WORKER}/assets/assets`);
const routed = files.filter((file) => !rules.includes(`!/assets/${file}`));

if (routed.length > 0) {
  console.error(
    `${CONFIG} sends ${routed.length} /assets/ files through the Worker, as ${routed[0]}. ` +
      "Carry the Void patch forward: docs/development.md, Deployment.",
  );
  process.exit(1);
}
