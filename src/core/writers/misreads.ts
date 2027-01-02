/** Where a reader would hear another sound than the one a spelling stands for. */
import type { Misreading } from "../../config/language.js";
import { memo } from "../../utils/memo.js";
import { ROOT_EDGE, type FittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import type { Pair } from "./pair-chain.js";
import type { Phone } from "./writer.js";

const VOWELS = [..."aeiou"];
/** How a spelling can start with vowel letters: `a`, or `au` for a longer one. */
const VOWEL_STARTS = VOWELS.flatMap((first) => [first, ...VOWELS.map((second) => first + second)]);
const CONSONANTS = [..."bcdfghjklmnpqrstvwxz"];
/** Starts that make the one vowel letter before them read short: *tapping*, *back*, *catch*, *badge*, *tax*. */
const CLOSING_STARTS = [...CONSONANTS.map((letter) => letter + letter), "ck", "tch", "dge", "x"];

/** Starts of the next spelling that could misread after these letters. */
function riskyStarts(letters: string): readonly string[] {
  if (/^[aeiou]{2,}$/.test(letters)) return VOWEL_STARTS;
  if (/^[aeiouy]$/.test(letters)) return CLOSING_STARTS;
  const last = letters.slice(-1);
  if (!CONSONANTS.includes(last)) return [];
  return letters.endsWith(last + last) ? [last] : [last + last];
}

/**
 * Risky starts that no dictionary root has after each pair: a run of vowel letters
 * (`peeeecap`), one consonant letter three times (`hollle`), and letters that make
 * a long vowel read short (`yummy` for "YOO-mee").
 */
function unseenRuns({ pairs, follows }: FittedPairBigramTable): ReadonlyMap<string, readonly string[]> {
  return new Map(pairs.flatMap((pair, index) => {
    if (index === ROOT_EDGE) return [];
    const next = follows[index].filter((_, i) => i % 2 === 0).map((follower) => pairs[follower].split(" ")[0]);
    return [[pair, riskyStarts(pair.split(" ")[0]).filter((start) => !next.some((letters) => letters.startsWith(start)))]];
  }));
}

export function createMisreads(rules: readonly Misreading[], table: FittedPairBigramTable) {
  const runs = unseenRuns(table);
  const spells = ({ forms, sound }: Misreading, { letters }: Pair, key: string) =>
    sound === key && ("endingIn" in forms ? letters.endsWith(forms.endingIn) : forms.includes(letters));
  const rulesFor = memo((pair: Pair) => rules.filter((rule) => spells(rule, pair, pair.key)));
  return {
    /** Tells which spellings misread right after this one. */
    afterPair(pair: Pair): (next: Pair) => boolean {
      const own = rulesFor(pair);
      const starts = [...runs.get(`${pair.letters} ${pair.key}`) ?? [], ...own.flatMap(({ before = [] }) => before)];
      const endings = own.flatMap(({ beforeLast = [] }) => beforeLast);
      return ({ letters, key }) => starts.some((start) => letters.startsWith(start)) || (key.endsWith("$") && endings.includes(letters));
    },
    beforeSound: (pair: Pair, phones: readonly Phone[], at: number): boolean => rulesFor(pair)
      .some(({ beforeSounds, afterConsonantBefore, exceptBeforeSounds }) => {
        const { sound } = phones[at];
        const previous: Phone | undefined = phones[at - pair.width - 1];
        return (beforeSounds?.includes(sound) && phones.length - at > 2)
          || (afterConsonantBefore?.includes(sound) && previous !== undefined && previous.position !== "nucleus")
          || exceptBeforeSounds?.includes(sound) === false;
      }),
    atEnd: memo((pair: Pair): boolean =>
      rules.some((rule) => (rule.atRootEnd || rule.exceptBeforeSounds) && spells(rule, pair, pair.key.replace(/[+-]\$$/, "")))),
  };
}
