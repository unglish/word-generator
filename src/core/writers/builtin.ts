/** Register the shipped writer under its id. */
import { FITTED_PAIR_TRIGRAM_WRITER_ID } from "../../config/builtin-ids.js";
import { createFittedPairTrigramWriter } from "./fitted-pair-trigram.js";
import { fittedPairTrigramConfigFromLanguage } from "./language-adapters.js";
import { registerWriter } from "./registry.js";

registerWriter({
  id: FITTED_PAIR_TRIGRAM_WRITER_ID,
  configFromLanguage: fittedPairTrigramConfigFromLanguage,
  create: createFittedPairTrigramWriter,
});
