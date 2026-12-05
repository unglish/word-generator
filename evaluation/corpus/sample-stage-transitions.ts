/** Sample finished counts at each configured root length through the public API. */
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import type { LanguageConfig, MorphologyConfig } from "../../src/config/language.js";
import { checkoutOptions, loadGenerator } from "../quality/generator-checkout.js";
import { jsonDigest } from "./identity.js";

const directory = resolve(process.argv[2] ?? ".");
const git = (...args: string[]) => execFileSync("git", ["-C", directory, ...args], { encoding: "utf8" }).trim();

if (git("status", "--porcelain", "--", "src")) {
  throw new Error("Use a clean generator source tree for transition sampling");
}

type LexiconTable<T> = T | { lexicon: T; text: T };
interface TransitionConfig {
  morphology?: { templateWeights: LexiconTable<MorphologyConfig["templateWeights"]> };
  phonemeLengthWeights: LexiconTable<LanguageConfig["phonemeLengthWeights"]>;
  phonemeToSyllableWeights: LexiconTable<LanguageConfig["phonemeToSyllableWeights"]>;
}

function lexiconWeights<T extends object>(weights: LexiconTable<T>): T {
  return "lexicon" in weights ? weights.lexicon : weights;
}

function replaceLexiconWeights<T extends object>(weights: LexiconTable<T>, replacement: T): LexiconTable<T> {
  return "lexicon" in weights ? { ...weights, lexicon: replacement } : replacement;
}

const checkout = await loadGenerator(directory);
const { createGenerator, createSeededRng } = checkout;
if (!createGenerator) throw new Error("Transition sampling requires a checkout with createGenerator.");
const config = checkout.englishConfig as TransitionConfig;
const templateWeights = config.morphology && lexiconWeights(config.morphology.templateWeights);
const syllablesByPhone = lexiconWeights(config.phonemeToSyllableWeights);
const sampleSize = 30_000;
const seedBase = 491004;
const counts: Record<number, Record<number, number>> = {};

for (const syllables of Object.keys(templateWeights?.byRootSyllables ?? {}).map(Number)) {
  const phonemeWeights: [number, number][] = [];
  const syllableWeights: Record<number, [number, number][]> = {};
  for (const [phones, options] of Object.entries(syllablesByPhone)) {
    const weight = options.find(([count]) => count === syllables)?.[1];
    if (weight === undefined) continue;
    phonemeWeights.push([Number(phones), weight]);
    syllableWeights[Number(phones)] = [[syllables, 1]];
  }
  // Force the distribution through configuration so all root lengths use the
  // same path, including 8, which exceeds the public syllableCount override.
  const generator = createGenerator({
    ...config,
    phonemeLengthWeights: replaceLexiconWeights(config.phonemeLengthWeights, phonemeWeights),
    phonemeToSyllableWeights: replaceLexiconWeights(config.phonemeToSyllableWeights, syllableWeights),
  });
  const histogram: Record<number, number> = {};
  const options = checkoutOptions(checkout, { rand: createSeededRng(seedBase + syllables), morphology: true });
  for (let i = 0; i < sampleSize; i++) {
    const word = generator.generateWord(options);
    if (word.lexical?.root.length !== syllables) throw new Error(`Generated an unexpected root length for ${syllables}`);
    const finished = word.syllables.length;
    histogram[finished] = (histogram[finished] ?? 0) + 1;
  }
  counts[syllables] = histogram;
}
console.log(JSON.stringify({
  generatorRevision: git("rev-parse", "HEAD"),
  generatorSourceTree: git("rev-parse", "HEAD:src"),
  sampleSize,
  seedBase,
  countsDigest: jsonDigest(counts),
  counts,
}, null, 2));
