/**
 * Translate a `LanguageConfig` into each shipped writer's own config, once,
 * when a generator is created. Writers other than `legacy` never see the
 * language config.
 */
import type { LanguageConfig } from "../../config/language.js";
import type { FittedContextFreeConfig } from "./fitted-context-free.js";
import type { MisreadPair, ShortVowelPair } from "./fitted-pair-chain.js";
import type { FittedPairBigramConfig } from "./fitted-pair-bigram.js";
import { loadFittedPairBigramTable, ROOT_EDGE, type FittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import { loadFittedPairJoinTable } from "./fitted-pair-join-data.js";
import { createJoinOdds } from "./fitted-pair-joins.js";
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

/** The table's one-sound pairs, as letters and sound. */
const oneSoundPairs = (table: FittedPairBigramTable): (readonly [string, string])[] =>
  table.pairs.filter((_, index) => index !== ROOT_EDGE).map((pair) => pair.split(" "))
    .filter((parts) => parts.length === 2).map(([letters, sound]) => [letters, sound] as const);

/**
 * The language's letters that read as another sound before some letters, as
 * pairs of `table`. A hard letter (`c` for /k/) misreads before its soft
 * letters (e, i, y), as the last letter of any pair for its sound (`c`,
 * `cc`). A letter context's forms (`c` and `sc` for /s/) misread before its
 * hard letters (a, o, u). A context limited to some onsets is left out: the
 * chain reads letters, not syllable slots.
 */
function misreadPairs(config: LanguageConfig, table: FittedPairBigramTable): MisreadPair[] {
  const constraints = config.writtenFormConstraints;
  const pairs = oneSoundPairs(table);
  const hard = (constraints?.hardLetters ?? []).flatMap(({ phoneme, letter, softBefore }) =>
    pairs.filter(([letters, sound]) => sound === phoneme && letters.endsWith(letter))
      .map(([letters]) => ({ letters, sound: phoneme, before: softBefore })));
  const soft = (constraints?.letterContexts ?? []).filter((context) => !context.onsetBefore)
    .flatMap(({ phoneme, forms, hardBefore }) => forms.map((letters) => ({ letters, sound: phoneme, before: hardBefore })));
  return [...hard, ...soft];
}

/**
 * The language's spellings that follow only a short vowel letter: a hard
 * letter's `afterShortVowel` (`ck` for /k/) when its rule says
 * `onlyAfterShortVowel`, with the rule's `shortVowels`.
 */
function shortVowelPairs(config: LanguageConfig): ShortVowelPair[] {
  return (config.writtenFormConstraints?.hardLetters ?? []).filter((rule) => rule.onlyAfterShortVowel)
    .map(({ afterShortVowel, phoneme, shortVowels }) => ({ letters: afterShortVowel, sound: phoneme, vowels: shortVowels }));
}

/**
 * The pair bigram's config, the two-pair histories and join odds fitted with
 * it, the pairs the next letter would misread and the pairs that follow only
 * a short vowel letter.
 */
export function fittedPairTrigramConfigFromLanguage(config: LanguageConfig): FittedPairTrigramConfig {
  const bigram = fittedPairBigramConfigFromLanguage(config);
  return {
    ...bigram, trigrams: loadFittedPairTrigramTable(bigram.table), misread: misreadPairs(config, bigram.table),
    afterShortVowel: shortVowelPairs(config), joins: createJoinOdds(loadFittedPairJoinTable(bigram.table)),
  };
}
