/** Today's writer behind the writer seam (#604 W1). */
import type { LanguageConfig } from "../../config/language.js";
import { createWrittenFormGenerator } from "../write.js";
import type { WriterDefinition } from "./registry.js";

export const LEGACY_WRITER_ID = "legacy";

/**
 * Wraps `createWrittenFormGenerator` unchanged. Its config is the whole
 * language config for now; #594 step 4 narrows it to the `spelling` section.
 */
export const legacyWriter: WriterDefinition<LanguageConfig> = {
  id: LEGACY_WRITER_ID,
  configFromLanguage: (config) => config,
  create: (config) => ({ id: LEGACY_WRITER_ID, write: createWrittenFormGenerator(config) }),
};
