// Checks that demo/unglish-worker.js is what the current source builds, and that it makes the known words.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { build } from "vite";

const { output } = await build({ configFile: "vite.config.js", logLevel: "warn", build: { write: false } });
const code = readFileSync("demo/unglish-worker.js", "utf8");
assert.ok(
  code === output.find(({ fileName }) => fileName === "unglish-worker.js").code,
  "demo/unglish-worker.js is out of date. Run npm run build.",
);

const worker = createContext({ TextEncoder, TextDecoder, performance, structuredClone });
worker.self = worker;
runInContext(code, worker);
const golden = JSON.parse(readFileSync("src/core/golden-output.joint-rime-onset.json", "utf8"));
for (const { seed, morphology, words: [expected] } of golden.cases) {
  const { written, pronunciation, trace } = worker.unglish.generateWord({ seed, morphology, trace: true });
  assert.equal(trace.engine, "joint-rime-onset");
  assert.deepEqual({ ...written, pronunciation }, expected);
}
console.log("demo worker is in sync");
