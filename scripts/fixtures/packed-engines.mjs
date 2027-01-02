// Replays known words from the installed package, and compares its worker pool with a single thread.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import * as american from "@unglish/word-generator";
import { britishEnglishConfig } from "@unglish/word-generator/british-english";
import { createSeededRng } from "@unglish/word-generator/dist/utils/random.js";
import { createWordPool } from "@unglish/word-generator/parallel";

const { createGenerator, englishConfig } = american;
const british = createGenerator(britishEnglishConfig);

const require = createRequire(join(process.cwd(), "package.json"));
assert.equal(require("@unglish/word-generator/dist/utils/random").createSeededRng(1)(), createSeededRng(1)());

for (const [{ generateWord }, golden] of [
  [american, "golden-output.joint-rime-onset.json"],
  [createGenerator(englishConfig), "golden-output.joint-rime-onset.json"],
  [british, "golden-output.british-english.json"],
]) {
  for (const { seed, morphology, words: [expected] } of JSON.parse(readFileSync(golden, "utf8")).cases) {
    const { written, pronunciation, trace } = generateWord({ seed, morphology, trace: true });
    assert.equal(trace.engine, "joint-rime-onset");
    assert.deepEqual({ ...written, pronunciation }, expected);
  }
}

const fromSounds = {
  ...englishConfig,
  phonology: { ...englishConfig.phonology, stress: { rule: "penultimate" } },
  root: { engine: "phonotactics", generationWeights: englishConfig.root.generationWeights },
};
for (const [config, { generateWords }, options] of [
  [undefined, american, { seed: 42 }],
  [britishEnglishConfig, british, { seed: 42 }],
  [fromSounds, createGenerator(fromSounds), { seed: 42, morphology: false, trace: true }],
]) {
  const pool = createWordPool({ workers: 2, config });
  const words = generateWords(600, options);
  assert.deepEqual(await pool.generateWords(600, options), words);
  const compact = words.map(({ written, pronunciation }) => ({ ...written, pronunciation }));
  assert.deepEqual(await pool.generateCompact(600, options), compact);
  assert.deepEqual(await pool.generateStrings(600, options), words.map(({ written }) => written.clean));
  await pool.close();
}
