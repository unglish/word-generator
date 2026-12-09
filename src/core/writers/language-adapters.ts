/**
 * Translate a `LanguageConfig` into each shipped writer's own config, once,
 * when a generator is created. Writers other than `legacy` never see the
 * language config.
 */
import type { LanguageConfig } from "../../config/language.js";
import type { FittedContextFreeConfig } from "./fitted-context-free.js";
import { loadFittedWriterTable } from "./fitted-writer-data.js";

/**
 * The fitted table, and for each sound in the language's inventory that the
 * table lacks, the inventory's most frequent spelling of it.
 */
export function fittedContextFreeConfigFromLanguage(config: LanguageConfig): FittedContextFreeConfig {
  const table = loadFittedWriterTable();
  const fallback: Record<string, string> = {};
  for (const { sound } of config.phonemes) {
    if (table.sounds[sound] || fallback[sound]) continue;
    let best: { form: string; frequency: number } | undefined;
    for (const { phoneme, form, frequency } of config.graphemes) {
      if (phoneme === sound && form && frequency > (best?.frequency ?? 0)) best = { form, frequency };
    }
    if (!best) throw new Error(`Neither the fitted writer table nor the grapheme inventory spells /${sound}/.`);
    fallback[sound] = best.form;
  }
  return { table, fallback };
}
