import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { createSeededRng } from "../../src/index.js";
import type { Word, WordGenerationOptions } from "../../src/types.js";
import type { ArchivedProtocol } from "./model.js";

type HistoricalMode = ArchivedProtocol["profiles"][number]["options"]["mode"];
type CheckoutOptions = WordGenerationOptions & { mode?: HistoricalMode };
type CheckoutGenerator = { generateWord: (options: CheckoutOptions) => Word };
type GeneratorCheckout = CheckoutGenerator & {
  createSeededRng: typeof createSeededRng;
  englishConfig: object;
  supportsGenerationModes: boolean;
  createGenerator?: (config: object) => CheckoutGenerator;
};

/** Load the public API of the checkout being measured, which may be another revision. */
export async function loadGenerator(generatorRoot: string): Promise<GeneratorCheckout> {
  const api: unknown = await import(pathToFileURL(join(generatorRoot, "src/index.ts")).href);
  const invalid = (name: string) => new Error(`Generator checkout ${generatorRoot} must export ${name} from src/index.ts.`);
  if (typeof api !== "object" || api === null) throw invalid("a generator API");
  if (!("createSeededRng" in api) || typeof api.createSeededRng !== "function") throw invalid("a createSeededRng function");
  if (!("generateWord" in api) || typeof api.generateWord !== "function") throw invalid("a generateWord function");
  if (!("englishConfig" in api) || typeof api.englishConfig !== "object" || api.englishConfig === null || Array.isArray(api.englishConfig)) {
    throw invalid("an englishConfig object");
  }
  const { englishConfig } = api;
  // Older releases included mode even before they exposed phoneme length weights.
  const supportsGenerationModes = !("phonemeLengthWeights" in englishConfig && Array.isArray(englishConfig.phonemeLengthWeights));
  return {
    createSeededRng: api.createSeededRng as GeneratorCheckout["createSeededRng"],
    generateWord: api.generateWord as GeneratorCheckout["generateWord"],
    englishConfig,
    supportsGenerationModes,
    createGenerator: "createGenerator" in api && typeof api.createGenerator === "function"
      ? api.createGenerator as GeneratorCheckout["createGenerator"]
      : undefined,
  };
}

export function checkoutOptions(generator: Pick<GeneratorCheckout, "supportsGenerationModes">, options: CheckoutOptions): CheckoutOptions {
  const { mode = "lexicon", ...generation } = options;
  if (generator.supportsGenerationModes) return { ...generation, mode };
  if (mode === "text") throw new Error("Historical text profiles require a generator checkout that supports text generation.");
  return generation;
}
