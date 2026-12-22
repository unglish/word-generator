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

const VOWEL_LETTERS = [..."aeiou"];
/** How a spelling can start with vowel letters: `a`, or `au` for a longer one. */
const VOWEL_STARTS = VOWEL_LETTERS.flatMap((first) => [first, ...VOWEL_LETTERS.map((second) => first + second)]);

/**
 * Spellings of two or more vowel letters, before each start of vowel letters
 * that no fitted root writes after them. English turns to y or w there, as in
 * *payout* and *flower*, where the chain alone would run on (`peeeecap`).
 */
function unseenVowelRuns(table: FittedPairBigramTable): MisreadPair[] {
  return table.pairs.flatMap((pair, index) => {
    const [letters, ...sounds] = pair.split(" ");
    if (!/^[aeiou]{2,}$/.test(letters)) return [];
    const next = table.follows[index].filter((_, i) => i % 2 === 0).map((follower) => table.pairs[follower].split(" ")[0]);
    const before = VOWEL_STARTS.filter((start) => !next.some((group) => group.startsWith(start)));
    return before.length ? [{ letters, sound: sounds.join(" "), before }] : [];
  });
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
    misread: [...misreadPairs(config, table), ...unseenVowelRuns(table)],
    joins: createJoinOdds(loadFittedPairJoinTable(table)),
    oneLetterWords: config.writtenFormConstraints?.oneLetterWords
      ? new Map(config.writtenFormConstraints.oneLetterWords.map((rule) => [rule.phoneme, rule]))
      : undefined,
    // Shares are counts among the 20,848 fitted roots that spell the first sound on its own (#619).
    initialSpellings: [
      { letters: "gn", sound: "n", mostShare: { longer: 3 / 444 } },
      { letters: "kh", sound: "k", avoid: ["ch"], mostShare: { oneSyllable: 1 / 290, longer: 2 / 1719 } },
      { letters: "pf", sound: "f" },
      { letters: "ph", sound: "f", mostShare: { oneSyllable: 7 / 222 } },
    ],
  };
}
