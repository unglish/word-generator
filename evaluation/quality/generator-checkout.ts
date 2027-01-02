/** The public API of a generator checkout, which may be another revision, and what its configs look like. */
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { createSeededRng } from "../../src/index.js";
import type { Word, WordGenerationOptions } from "../../src/types.js";
import type { Profile } from "./model.js";

type CheckoutOptions = WordGenerationOptions & Pick<Profile["options"], "mode">;
interface WordGenerator { generateWord: (options: CheckoutOptions) => Word }
export interface GeneratorCheckout extends WordGenerator {
  createSeededRng: typeof createSeededRng;
  englishConfig: object;
  /** Early revisions have only the English generator. */
  createGenerator?: (config: object) => WordGenerator;
}

/** Load the checkout's public API. */
export async function loadGenerator(generatorRoot: string): Promise<GeneratorCheckout> {
  const api: GeneratorCheckout = await import(pathToFileURL(join(generatorRoot, "src/index.ts")).href);
  const invalid = (name: string) => new Error(`Generator checkout ${generatorRoot} must export ${name} from src/index.ts.`);
  for (const name of ["createSeededRng", "generateWord"] as const) {
    if (typeof api[name] !== "function") throw invalid(`a ${name} function`);
  }
  if (!api.englishConfig || typeof api.englishConfig !== "object" || Array.isArray(api.englishConfig)) {
    throw invalid("an englishConfig object");
  }
  return api;
}

interface LengthTargets {
  phonemeLengthWeights: [number, number][];
  phonemeToSyllableWeights: Record<number, [number, number][]>;
}

// Configs group their settings into sections since #594. Earlier releases kept them flat.
const isSectioned = (config: object): config is { root: object; targets: object } => "root" in config && "targets" in config;

/** A checkout's config with another root engine, in that checkout's own config shape. */
export const withRootEngine = (config: object, engine: string): object =>
  isSectioned(config) ? { ...config, root: { ...config.root, engine } } : { ...config, rootEngine: engine };

/** A checkout's root length targets, or undefined for a release that had none. */
export function lengthTargets(config: object): LengthTargets | undefined {
  const hasTargets = (holder: object): holder is LengthTargets => "phonemeLengthWeights" in holder;
  const holder = isSectioned(config) ? config.targets : config;
  return hasTargets(holder) ? holder : undefined;
}

/** A checkout's config with other root length targets, in that checkout's own config shape. */
export const withLengthTargets = (config: object, targets: LengthTargets): object =>
  isSectioned(config) ? { ...config, targets: { ...config.targets, ...targets } } : { ...config, ...targets };

/** The options as the checkout takes them. Releases without length targets want to be told that they generate a lexicon. */
export function checkoutOptions(
  { englishConfig }: Pick<GeneratorCheckout, "englishConfig">, { mode = "lexicon", ...options }: CheckoutOptions,
): CheckoutOptions {
  if (!lengthTargets(englishConfig)) return { ...options, mode };
  if (mode === "text") throw new Error("Historical text profiles require a generator checkout that supports text generation.");
  return options;
}
