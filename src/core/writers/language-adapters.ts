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
import type { FittedReadBackConfig } from "./fitted-read-back.js";
import { loadFittedReadBackTable } from "./fitted-read-back-data.js";
import { loadFittedPairTrigramTable } from "./fitted-pair-trigram-data.js";
import { loadFittedWriterTable } from "./fitted-writer-data.js";
import { readBackFallback } from "./read-back.js";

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

/**
 * A pair chain's config, the read-back table, and the reader's letters for
 * each stress-keyed sound of the inventory that the table never spells.
 */
function readBackConfig(config: LanguageConfig, chain: FittedPairBigramConfig | FittedPairTrigramConfig): FittedReadBackConfig {
  const readBack = loadFittedReadBackTable();
  if (readBack.source.alignedDigest !== chain.table.source.alignedDigest) {
    throw new Error("The read-back table was not fitted with the pair tables.");
  }
  const inventory = config.phonemes.map(({ sound }) => sound);
  return { ...chain, readBack, readBackFallback: readBackFallback(readBack.pairs, inventory, chain.fallback) };
}

/** The pair bigram's config with the read-back table. */
export function fittedPairBigramReadBackConfigFromLanguage(config: LanguageConfig): FittedReadBackConfig {
  return readBackConfig(config, fittedPairBigramConfigFromLanguage(config));
}

/** The pair trigram's config with the read-back table. */
export function fittedPairTrigramReadBackConfigFromLanguage(config: LanguageConfig): FittedReadBackConfig {
  return readBackConfig(config, fittedPairTrigramConfigFromLanguage(config));
}
