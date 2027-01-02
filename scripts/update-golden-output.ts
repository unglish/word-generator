/** Records the golden words again, for a change that is meant to alter them: `npm run golden:update`. */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { captureGoldenOutput, GOLDEN_VARIETIES } from "../src/test-support/golden-output.js";

for (const { config, fixture } of GOLDEN_VARIETIES) {
  writeFileSync(fixture, captureGoldenOutput(config));
  console.log(`Wrote ${fileURLToPath(fixture)}`);
}
