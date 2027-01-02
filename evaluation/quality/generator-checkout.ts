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

/** Where a checkout's config holds its root lengths: today, since #594 and before it. The first releases had none. */
const LENGTH_SETTINGS = ["rootLengths", "targets", "phonemeLengthWeights"];

/** The options as the checkout takes them. Releases without root lengths want to be told that they generate a lexicon. */
export function checkoutOptions(
  { englishConfig }: Pick<GeneratorCheckout, "englishConfig">, { mode = "lexicon", ...options }: CheckoutOptions,
): CheckoutOptions {
  if (!LENGTH_SETTINGS.some(setting => setting in englishConfig)) return { ...options, mode };
  if (mode === "text") throw new Error("Historical text profiles require a generator checkout that supports text generation.");
  return options;
}
