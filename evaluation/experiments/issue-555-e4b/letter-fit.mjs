const output = process.env.EVIDENCE_OUT;
if (!output) throw new Error("Set EVIDENCE_OUT to an empty output directory.");
import { readFileSync, writeFileSync } from "node:fs";
import { createGenerator, englishConfig, createSeededRng } from "../../../src/index.ts";

const reference = JSON.parse(readFileSync(new URL("../../../data/cmu/cmu-length-baseline.json", import.meta.url))).bySylLen["1"];
const [engine, requestedSeed] = process.argv.slice(2);
const generator = createGenerator({ ...englishConfig, rootEngine: engine });
const seed = Number(requestedSeed);
const rand = createSeededRng(seed);
const count = 200_000;
const byLen = {};
let monosyllables = 0;
let totalLetters = 0;
for (let i = 0; i < count; ++i) {
  const word = generator.generateWord({ mode: "lexicon", morphology: false, rand });
  if (word.syllables.length !== 1) continue;
  const letters = word.written.clean.length;
  byLen[letters] = (byLen[letters] ?? 0) + 1;
  totalLetters += letters;
  monosyllables++;
}
const result = { engine, seed, draws: count, monosyllables, totalLetters, byLen, reference: reference.byLen };
writeFileSync(`${output}/english-e4b-letter-${engine}-${seed}.json`, JSON.stringify(result));
