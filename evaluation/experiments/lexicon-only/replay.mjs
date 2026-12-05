import { createHash } from "node:crypto";
import { createGenerator, createSeededRng, englishConfig, generateWord, generateWords } from "@unglish/word-generator";
import "@unglish/word-generator/dist/core/engines/sound-first.js";

const before = process.argv[2] === "before";
const options = before ? { mode: "lexicon" } : {};
const engines = ["legacy-weighted", "joint-rime-onset", "sound-first"];
const seeds = [42, 96, 1726, 914390, 0xffffffff, ...Array.from({length: 251}, (_, i) => i)];
const presets = [
  ["auto", { trace: true }],
  ["bare", { morphology: false, trace: true }],
  ["one syllable", { syllableCount: 1, trace: true }],
  ["two syllables", { syllableCount: 2, trace: true }],
  ["three syllables", { syllableCount: 3, morphology: false, trace: true }],
  ["seven syllables", { syllableCount: 7, trace: true }],
  ["no trace", { trace: false }],
];
const suites = [];

function digest(words) {
  return createHash("sha256").update(JSON.stringify(words)).digest("hex");
}

for (const engine of engines) {
  const generator = createGenerator({ ...englishConfig, rootEngine: engine });
  for (const [name, preset] of presets) {
    const words = seeds.map(seed => generator.generateWord({ seed, ...options, ...preset }));
    suites.push({ api: "createGenerator", engine, name, words: words.length, digest: digest(words) });
  }
  const rand = createSeededRng(412);
  const words = Array.from({ length: 256 }, () => generator.generateWord({ ...options, rand, trace: true }));
  suites.push({ api: "createGenerator", engine, name: "shared stream", words: words.length, digest: digest(words) });
}
const implicitWords = seeds.map(seed => generateWord({ seed, trace: true }));
suites.push({ api: "generateWord", name: "implicit defaults", words: implicitWords.length, digest: digest(implicitWords) });
const batch = generateWords(512, { ...options, seed: 42, trace: true });
suites.push({ api: "generateWords", name: "seeded batch", words: batch.length, digest: digest(batch) });
console.log(JSON.stringify(suites, null, 2));
