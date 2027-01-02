/**
 * Checks that generated roots have as many sounds as the config plans. Exits with 1 if they do not.
 *
 *   npm run analyze:phoneme-length -- [--sample 200000] [--seed 42]
 */
import { parseArgs } from "node:util";
import { createSeededRng, englishConfig, generateWord } from "../src/index.js";
import { wholeNumber } from "./lib/cli.js";

/** How far each length's share may be from the plan, in percentage points. */
const MAX_GAP = 1;

const { values } = parseArgs({ options: { sample: { type: "string", default: "200000" }, seed: { type: "string", default: "42" } } });
const sample = wholeNumber(values.sample, "--sample");
const rand = createSeededRng(Number(values.seed));

const counts = new Map<number, number>();
for (let i = 0; i < sample; i++) {
  const { syllables } = generateWord({ rand, morphology: false });
  const sounds = syllables.flatMap(({ onset, nucleus, coda }) => [...onset, ...nucleus, ...coda]).length;
  counts.set(sounds, (counts.get(sounds) ?? 0) + 1);
}

console.log("phonemes | generated% | target%   | delta");
console.log("---------|------------|-----------|------");
const failed = englishConfig.targets.phonemeLengthWeights.filter(([phonemes, target]) => {
  const generated = (counts.get(phonemes) ?? 0) / sample * 100;
  const gap = generated - target;
  const cells = [String(phonemes).padEnd(8), generated.toFixed(2).padEnd(10), target.toFixed(2).padEnd(9)];
  console.log(`${cells.join(" | ")} | ${gap >= 0 ? "+" : ""}${gap.toFixed(2)}`);
  return Math.abs(gap) > MAX_GAP;
});

console.log(`\n${sample.toLocaleString()} words, seed ${values.seed}. Each length may be ${MAX_GAP.toFixed(1)}pp from its target.`);
console.log(failed.length ? `FAILED at ${failed.map(([phonemes]) => phonemes).join(", ")} phonemes.` : "PASSED.");
process.exitCode = failed.length ? 1 : 0;
