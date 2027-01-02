/** Sample finished counts at each configured root length through the public API. */
import { resolve } from "node:path";
import { git } from "../quality/git.js";
import { checkoutOptions, loadGenerator } from "../quality/generator-checkout.js";
import { jsonDigest } from "./identity.js";

const SAMPLE_SIZE = 30_000;
const SEED_BASE = 491004;
/** Longer than the public `syllableCount` option allows. */
const LONGEST_ROOT = 8;

interface PairLengths {
  phonemeLengthWeights: [phonemes: number, weight: number][];
  phonemeToSyllableWeights: Record<number, [syllables: number, weight: number][]>;
}
/** A checkout's config today, since #594 and before it. */
type CheckoutConfig =
  | { rootLengths: Record<number, Record<number, number>> }
  | { targets: PairLengths }
  | PairLengths;

/** The config with roots of this many syllables alone. */
function withRootSyllables(config: CheckoutConfig, syllables: number): CheckoutConfig {
  if ("rootLengths" in config) {
    const rootLengths = Object.fromEntries(Object.entries(config.rootLengths)
      .flatMap(([phonemes, { [syllables]: weight }]) => weight ? [[phonemes, { [syllables]: weight }]] : []));
    return { ...config, rootLengths };
  }
  if ("targets" in config) return { ...config, targets: { ...config.targets, ...withPairLengths(config.targets, syllables) } };
  return { ...config, ...withPairLengths(config, syllables) };
}
function withPairLengths({ phonemeToSyllableWeights }: PairLengths, syllables: number): PairLengths {
  const phonemeLengthWeights = Object.entries(phonemeToSyllableWeights).flatMap(([phonemes, options]): [number, number][] =>
    options.flatMap(([count, weight]) => count === syllables ? [[Number(phonemes), weight]] : []));
  return {
    phonemeLengthWeights,
    phonemeToSyllableWeights: Object.fromEntries(phonemeLengthWeights.map(([phonemes]) => [phonemes, [[syllables, 1]]])),
  };
}

const directory = resolve(process.argv[2] ?? ".");
if (git(directory, "status", "--porcelain", "--", "src")) throw new Error("Use a clean generator source tree for transition sampling");
const checkout = await loadGenerator(directory);
const { createGenerator, createSeededRng, englishConfig } = checkout;
if (!createGenerator) throw new Error("Transition sampling requires a checkout with createGenerator.");

const counts: Record<number, Record<number, number>> = {};
for (let syllables = 1; syllables <= LONGEST_ROOT; syllables++) {
  // Force the length through the config, so every root length takes the same path.
  const generator = createGenerator(withRootSyllables(englishConfig as CheckoutConfig, syllables));
  const finished = counts[syllables] = {} as Record<number, number>;
  const options = checkoutOptions(checkout, { rand: createSeededRng(SEED_BASE + syllables), morphology: true });
  for (let i = 0; i < SAMPLE_SIZE; i++) {
    const word = generator.generateWord(options);
    if (word.lexical?.root.length !== syllables) throw new Error(`Generated an unexpected root length for ${syllables}`);
    finished[word.syllables.length] = (finished[word.syllables.length] ?? 0) + 1;
  }
}
console.log(JSON.stringify({
  generatorRevision: git(directory, "rev-parse", "HEAD"),
  generatorSourceTree: git(directory, "rev-parse", "HEAD:src"),
  sampleSize: SAMPLE_SIZE, seedBase: SEED_BASE, countsDigest: jsonDigest(counts), counts,
}, null, 2));
