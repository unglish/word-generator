/**
 * Regenerate the golden-output fixtures checked by src/core/golden-output.test.ts.
 *
 *   npm run golden:update
 *
 * Run it only when a change is meant to alter generated output, and review the
 * fixture diff as part of the change.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { captureGoldenOutput, GOLDEN_VARIETIES, serializeGoldenOutput } from "../src/test-support/golden-output.js";

for (const { config, fixture } of GOLDEN_VARIETIES) {
  writeFileSync(fixture, serializeGoldenOutput(captureGoldenOutput(config)));
  console.log(`Wrote ${fileURLToPath(fixture)}`);
}
