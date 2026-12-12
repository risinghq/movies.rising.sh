// Fails when the build routes hashed JS through the Worker. patches/void@*.patch
// keeps it out, and bun drops that patch without an error when Void's version
// changes, so only the built config shows whether it still applies.
import { readFileSync } from "node:fs";

const CONFIG = ".cloudflare/output/v1/workers/default/worker.config.json";

type WorkerConfig = { assets?: { runWorkerFirst?: boolean | string[] } };

const { assets } = JSON.parse(readFileSync(CONFIG, "utf8")) as WorkerConfig;
const rules = Array.isArray(assets?.runWorkerFirst) ? assets.runWorkerFirst : [];

if (!rules.some((rule) => rule.startsWith("!/assets/"))) {
  console.error(
    `${CONFIG} sends every /assets/ file through the Worker. ` +
      "Carry the Void patch forward: docs/development.md, Deployment.",
  );
  process.exit(1);
}
