/**
 * Translate a `LanguageConfig` into each shipped writer's own config, once,
 * when a generator is created. Writers other than `legacy` never see the
 * language config.
 */
import type { LanguageConfig } from "../../config/language.js";
import type { FittedContextFreeConfig } from "./fitted-context-free.js";
import type { FittedPairBigramConfig } from "./fitted-pair-bigram.js";
import { loadFittedPairBigramTable, ROOT_EDGE } from "./fitted-pair-bigram-data.js";
import type { FittedPairTrigramConfig } from "./fitted-pair-trigram.js";
import { loadFittedPairTrigramTable } from "./fitted-pair-trigram-data.js";
import { loadFittedWriterTable } from "./fitted-writer-data.js";

/**
 * For each sound in the language's inventory that `spells` rejects, the
 * inventory's most frequent spelling of it.
 */
function inventoryFallback(config: LanguageConfig, spells: (sound: string) => boolean): Record<string, string> {
  const fallback: Record<string, string> = {};
  for (const { sound } of config.phonemes) {
    if (spells(sound) || fallback[sound]) continue;
    let best: { form: string; frequency: number } | undefined;
    for (const { phoneme, form, frequency } of config.graphemes) {
      if (phoneme === sound && form && frequency > (best?.frequency ?? 0)) best = { form, frequency };
    }
    if (!best) throw new Error(`Neither the fitted writer table nor the grapheme inventory spells /${sound}/.`);
    fallback[sound] = best.form;
  }
  return fallback;
}

/**
 * The fitted table, and for each sound in the language's inventory that the
 * table lacks, the inventory's most frequent spelling of it.
 */
export function fittedContextFreeConfigFromLanguage(config: LanguageConfig): FittedContextFreeConfig {
  const table = loadFittedWriterTable();
  return { table, fallback: inventoryFallback(config, (sound) => !!table.sounds[sound]) };
}

/**
 * The pair bigram table, and for each sound in the language's inventory that
 * no one-sound pair spells, the inventory's most frequent spelling of it.
 */
export function fittedPairBigramConfigFromLanguage(config: LanguageConfig): FittedPairBigramConfig {
  const table = loadFittedPairBigramTable();
  const spelled = new Set(table.pairs.filter((_, index) => index !== ROOT_EDGE)
    .map((pair) => pair.split(" ").slice(1)).filter((sounds) => sounds.length === 1).map(([sound]) => sound));
  return { table, fallback: inventoryFallback(config, (sound) => spelled.has(sound)) };
}

/** The pair bigram's config and the two-pair histories fitted with it. */
export function fittedPairTrigramConfigFromLanguage(config: LanguageConfig): FittedPairTrigramConfig {
  const bigram = fittedPairBigramConfigFromLanguage(config);
  return { ...bigram, trigrams: loadFittedPairTrigramTable(bigram.table) };
}
