/** Register the shipped writers under their ids. */
import { createFittedContextFreeWriter, FITTED_CONTEXT_FREE_WRITER_ID } from "./fitted-context-free.js";
import { createFittedPairBigramWriter, FITTED_PAIR_BIGRAM_WRITER_ID } from "./fitted-pair-bigram.js";
import { fittedContextFreeConfigFromLanguage, fittedPairBigramConfigFromLanguage } from "./language-adapters.js";
import { legacyWriter } from "./legacy.js";
import { registerWriter } from "./registry.js";

registerWriter(legacyWriter);
registerWriter({
  id: FITTED_CONTEXT_FREE_WRITER_ID,
  configFromLanguage: fittedContextFreeConfigFromLanguage,
  create: createFittedContextFreeWriter,
});
registerWriter({
  id: FITTED_PAIR_BIGRAM_WRITER_ID,
  configFromLanguage: fittedPairBigramConfigFromLanguage,
  create: createFittedPairBigramWriter,
});
