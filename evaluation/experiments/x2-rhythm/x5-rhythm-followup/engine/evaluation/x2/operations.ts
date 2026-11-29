import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const [, , cohorts, output] = process.argv;
const fit = process.env.X2_RHYTHM_FIT;
assert(cohorts && output && fit);
const analysis = fileURLToPath(new URL("../../../operations.py", import.meta.url));
const result = spawnSync("python3", [analysis, cohorts, fit, output], { stdio: "inherit" });
if (result.error) throw result.error;
assert.equal(result.status, 0);
