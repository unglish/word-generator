/**
 * Turn a config's spelling section into the shipped writer's own config.
 */
import type { WrittenFormConstraints } from "../../config/language.js";
import type { SpellingSection } from "../config-sections.js";
import type { MisreadPair } from "./fitted-pair-chain.js";
import { loadFittedPairBigramTable, ROOT_EDGE, type FittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import { loadFittedPairJoinTable } from "./fitted-pair-join-data.js";
import { createJoinOdds } from "./fitted-pair-joins.js";
import type { FittedPairTrigramConfig } from "./fitted-pair-trigram.js";
import { loadFittedPairTrigramTable } from "./fitted-pair-trigram-data.js";

const oneSoundPairs = (table: FittedPairBigramTable): (readonly [string, string])[] =>
  table.pairs.filter((_, index) => index !== ROOT_EDGE).map((pair) => pair.split(" "))
    .filter((parts) => parts.length === 2).map(([letters, sound]) => [letters, sound] as const);

function misreadPairs(constraints: WrittenFormConstraints, table: FittedPairBigramTable): MisreadPair[] {
  const pairs = oneSoundPairs(table);
  const hard = (constraints.hardLetters ?? []).flatMap(({ phoneme, letter, softBefore }) =>
    pairs.filter(([letters, sound]) => sound === phoneme && letters.endsWith(letter))
      .map(([letters]) => ({ letters, sound: phoneme, before: softBefore })));
  const soft = (constraints.letterContexts ?? []).flatMap(({
    phoneme, forms, hardBefore, hardBeforeSounds, hardBeforeLast, hardAfterConsonantBefore, hardExceptBeforeSounds, atRootEnd,
  }) =>
    forms.map((letters) => ({
      letters,
      sound: phoneme,
      before: hardBefore,
      ...(hardBeforeSounds ? { beforeSounds: hardBeforeSounds } : {}),
      ...(hardBeforeLast ? { beforeLast: hardBeforeLast } : {}),
      ...(hardAfterConsonantBefore ? { afterConsonantBefore: hardAfterConsonantBefore } : {}),
      ...(hardExceptBeforeSounds ? { exceptBeforeSounds: hardExceptBeforeSounds } : {}),
      ...(atRootEnd || hardExceptBeforeSounds ? { atEnd: true } : {}),
    })));
  return [...hard, ...soft];
}

const VOWEL_LETTERS = [..."aeiou"];
/** How a spelling can start with vowel letters: `a`, or `au` for a longer one. */
const VOWEL_STARTS = VOWEL_LETTERS.flatMap((first) => [first, ...VOWEL_LETTERS.map((second) => first + second)]);
const CONSONANT_LETTERS = [..."bcdfghjklmnpqrstvwxz"];
/** Starts that make the one vowel letter before them read short: *tapping*, *back*, *catch*, *badge*, *tax*. */
const CLOSING_STARTS = [...CONSONANT_LETTERS.map((letter) => letter + letter), "ck", "tch", "dge", "x"];

/** Starts of the next spelling that could misread after `letters`. */
function riskyStarts(letters: string): readonly string[] {
  if (/^[aeiou]{2,}$/.test(letters)) return VOWEL_STARTS;
  if (/^[aeiouy]$/.test(letters)) return CLOSING_STARTS;
  const last = letters.slice(-1);
  if (!CONSONANT_LETTERS.includes(last)) return [];
  return letters.endsWith(last + last) ? [last] : [last + last];
}

/**
 * Spellings before each start of the next one that would misread and that no
 * fitted root writes after them: a run of vowel letters (`peeeecap`), where
 * English turns to y or w as in *payout* and *flower*; one consonant letter
 * three times (`hollle`); and a vowel letter before letters that make it read
 * short (`yummy` for "YOO-mee").
 */
function unseenRuns(table: FittedPairBigramTable): MisreadPair[] {
  return table.pairs.flatMap((pair, index) => {
    const [letters, ...sounds] = pair.split(" ");
    const risky = index === ROOT_EDGE ? [] : riskyStarts(letters);
    if (!risky.length) return [];
    const next = table.follows[index].filter((_, i) => i % 2 === 0).map((follower) => table.pairs[follower].split(" ")[0]);
    const before = risky.filter((start) => !next.some((group) => group.startsWith(start)));
    return before.length ? [{ letters, sound: sounds.join(" "), before }] : [];
  });
}

function fallbackForUnseenSounds({ sounds, fallbackSpellings }: SpellingSection, table: FittedPairBigramTable): Record<string, string> {
  const spelled = new Set(oneSoundPairs(table).map(([, sound]) => sound));
  const fallback: Record<string, string> = {};
  for (const sound of sounds) {
    if (spelled.has(sound) || fallback[sound]) continue;
    const form = fallbackSpellings.get(sound);
    if (!form) throw new Error(`Neither the fitted writer table nor fallbackSpellings spells /${sound}/.`);
    fallback[sound] = form;
  }
  return fallback;
}

export function fittedPairTrigramConfig(spelling: SpellingSection): FittedPairTrigramConfig {
  const { constraints } = spelling;
  const table = loadFittedPairBigramTable();
  return {
    table,
    wordStartOnly: [{ letters: "x", sound: "z" }],
    fallback: fallbackForUnseenSounds(spelling, table),
    trigrams: loadFittedPairTrigramTable(table),
    misread: [...misreadPairs(constraints, table), ...unseenRuns(table)],
    joins: createJoinOdds(loadFittedPairJoinTable(table)),
    oneLetterWords: constraints.oneLetterWords
      ? new Map(constraints.oneLetterWords.map((rule) => [rule.phoneme, rule]))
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
