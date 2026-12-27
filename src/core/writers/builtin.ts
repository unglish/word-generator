/** Register the shipped writer under its id. */
import { FITTED_PAIR_TRIGRAM_WRITER_ID } from "../../config/builtin-ids.js";
import { createFittedPairTrigramWriter } from "./fitted-pair-trigram.js";
import { registerWriter } from "./registry.js";
import { fittedPairTrigramConfig } from "./spelling-adapter.js";

registerWriter({
  id: FITTED_PAIR_TRIGRAM_WRITER_ID,
  shared: true,
  configFromSpelling: fittedPairTrigramConfig,
  create: createFittedPairTrigramWriter,
});
