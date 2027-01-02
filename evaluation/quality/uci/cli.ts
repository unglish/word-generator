/** `npm run quality:uci`. See docs/uci-review-packet.md. */
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { writePacket } from "./packet.js";
import { buildReference } from "./reference.js";
import { verifyArchive } from "./verify-archive.js";

const [command, ...rest] = process.argv.slice(2);
const text = { type: "string" } as const;

async function run(): Promise<unknown> {
  switch (command) {
  case "verify-archive": {
    const { values } = parseArgs({ args: rest, options: { "root-strata": { type: "boolean", default: false } } });
    return verifyArchive(values["root-strata"]);
  }
  case "build-reference": {
    const { values: { dictionary, out } } = parseArgs({ args: rest, options: { dictionary: text, out: text } });
    if (!dictionary) throw new Error("--dictionary is required.");
    return buildReference(resolve(dictionary), out && resolve(out));
  }
  default: {
    const { values: { before, after, out, cohort } } = parseArgs({ args: process.argv.slice(2), options: {
      before: text, after: text, out: text, cohort: { type: "string", default: "development" },
    } });
    if (!before || !after || !out) throw new Error("--before, --after, and --out are required.");
    if (cohort !== "development" && cohort !== "validation") throw new Error("--cohort must be development or validation.");
    return writePacket({ before: resolve(before), after: resolve(after), cohort }, resolve(out));
  }
  }
}

try {
  console.log(JSON.stringify(await run(), null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
