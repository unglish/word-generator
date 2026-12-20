/**
 * Translate a `LanguageConfig` into the shipped writer's own config once per generator.
 */
import { readFallbackSpelling, type LanguageConfig } from "../../config/language.js";
import { optionalSetting } from "../../config/optional-setting.js";
import type { MisreadPair } from "./fitted-pair-chain.js";
import { loadFittedPairBigramTable, ROOT_EDGE, type FittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import { loadFittedPairJoinTable } from "./fitted-pair-join-data.js";
import { createJoinOdds } from "./fitted-pair-joins.js";
import type { FittedPairTrigramConfig } from "./fitted-pair-trigram.js";
import { loadFittedPairTrigramTable } from "./fitted-pair-trigram-data.js";

const oneSoundPairs = (table: FittedPairBigramTable): (readonly [string, string])[] =>
  table.pairs.filter((_, index) => index !== ROOT_EDGE).map((pair) => pair.split(" "))
    .filter((parts) => parts.length === 2).map(([letters, sound]) => [letters, sound] as const);

function misreadPairs(config: LanguageConfig, table: FittedPairBigramTable): MisreadPair[] {
  const constraints = config.writtenFormConstraints;
  const pairs = oneSoundPairs(table);
  const hard = (constraints?.hardLetters ?? []).flatMap(({ phoneme, letter, softBefore }) =>
    pairs.filter(([letters, sound]) => sound === phoneme && letters.endsWith(letter))
      .map(([letters]) => ({ letters, sound: phoneme, before: softBefore })));
  const soft = (constraints?.letterContexts ?? []).flatMap(({ phoneme, forms, hardBefore, atRootEnd }) =>
    forms.map((letters) => ({
      letters,
      sound: phoneme,
      before: hardBefore,
      ...(atRootEnd ? { atEnd: true } : {}),
    })));
  return [...hard, ...soft];
}

function fallbackForUnseenSounds(config: LanguageConfig, table: FittedPairBigramTable): Record<string, string> {
  const spelled = new Set(oneSoundPairs(table).map(([, sound]) => sound));
  const forms = optionalSetting(config, "fallbackSpellings");
  const fallback: Record<string, string> = {};
  for (const { sound } of config.phonemes) {
    if (spelled.has(sound) || fallback[sound]) continue;
    const form = readFallbackSpelling(forms, sound);
    if (!form) throw new Error(`Neither the fitted writer table nor fallbackSpellings spells /${sound}/.`);
    fallback[sound] = form;
  }
  return fallback;
}

export function fittedPairTrigramConfigFromLanguage(config: LanguageConfig): FittedPairTrigramConfig {
  const table = loadFittedPairBigramTable();
  return {
    table,
    fallback: fallbackForUnseenSounds(config, table),
    trigrams: loadFittedPairTrigramTable(table),
    misread: misreadPairs(config, table),
    joins: createJoinOdds(loadFittedPairJoinTable(table)),
    oneLetterWords: config.writtenFormConstraints?.oneLetterWords
      ? new Map(config.writtenFormConstraints.oneLetterWords.map((rule) => [rule.phoneme, rule]))
      : undefined,
    initialSpellings: [
      { letters: "kh", sound: "k", avoid: ["ch"] },
      { letters: "pf", sound: "f" },
      { letters: "ph", sound: "f" },
    ],
  };
}
