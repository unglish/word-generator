/** Draws a syllable's vowel from a dictionary's counts, given everything already known about the syllable. */
import type { Weights } from "../../config/language.js";
import type { Phoneme } from "../../types.js";
import { memo } from "../../utils/memo.js";
import { soundsOf } from "../../utils/phonemes.js";
import type { RNG } from "../../utils/random.js";
import { codaLengthIndex } from "../fitted-stress-data.js";
import type { StressedPlace } from "../fitted-stress.js";
import type { Phonology } from "../phonology.js";
import type { RepetitionPenalty } from "../root-repetition.js";
import { distribution, drawAccepted, sum } from "./distribution.js";
import type { FittedEngineTables, FittedPos, FittedStressLetter, FittedWeightedOutcome, RootLengthClass } from "./fitted-data.js";
import type { FinalRimes } from "./fitted-rimes.js";

type Rows = readonly FittedWeightedOutcome[];
type Factors = ReadonlyMap<string, number>;

/** How strongly thin onset counts lean on the onset's class, and those on the position. */
const BACKOFF = 64;
/** The least that a planned stress multiplies a vowel's weight by. */
const MIN_FACTOR = 1e-4;
/** Smoothing in syllables, or in pairs, at the overall shares. Held-out roots chose each. */
const PRIOR_CODA_LENGTH = 1;
const PRIOR_VOWEL_PAIRS = 16;
const PRIOR_ONSET = { mono: 256, longer: 16 };

const totalOf = (rows: Rows) => sum(rows.map(({ weight }) => weight));

function countsOf(rows: Rows): Map<string, number> {
  const counts = new Map<string, number>();
  for (const { outcome, weight } of rows) counts.set(outcome, (counts.get(outcome) ?? 0) + weight);
  return counts;
}

/** Vowels of one-syllable roots, by whether a coda follows. */
function monosyllableShares(rimes: Rows): Record<"open" | "closed", Factors> {
  const rows = rimes.map(({ outcome, weight }) => ({ outcome: outcome.split(" ")[0], weight, closed: outcome.includes(" ") }));
  const shares = (closed: boolean): Factors => {
    const own = rows.filter((row) => row.closed === closed);
    const counts = countsOf(own);
    const total = totalOf(own);
    return new Map(rows.map(({ outcome }) => [outcome, (counts.get(outcome) ?? 0) / total]));
  };
  return { open: shares(false), closed: shares(true) };
}

/** P(one coda sound, or more | vowel, closed) / P(the same | closed), by vowel. */
function codaLengthFactors(rimes: Rows): readonly [single: Factors, cluster: Factors] {
  const closed = rimes.map(({ outcome, weight }) => ({ sounds: outcome.split(" "), weight })).filter(({ sounds }) => sounds.length > 1);
  const all = countsOf(closed.map(({ sounds, weight }) => ({ outcome: sounds[0], weight })));
  const factors = (bucket: number): Factors => {
    const own = closed.filter(({ sounds }) => codaLengthIndex(sounds.length - 1) === bucket).map(({ sounds, weight }) => ({ outcome: sounds[0], weight }));
    const counts = countsOf(own);
    const share = totalOf(own) / sum([...all.values()]);
    return new Map([...all].map(([vowel, seen]) =>
      [vowel, ((counts.get(vowel) ?? 0) + PRIOR_CODA_LENGTH * share) / (seen + PRIOR_CODA_LENGTH) / share]));
  };
  return [factors(1), factors(2)];
}

/** P(second vowel | first vowel) / P(second vowel), for two vowels in a row (*radio*). */
function secondVowelFactors(pairs: FittedEngineTables["vowelPairs"]): ReadonlyMap<string, Factors> {
  const seconds = countsOf(Object.values(pairs).flatMap((counts) => Object.entries(counts).map(([outcome, weight]) => ({ outcome, weight }))));
  const all = sum([...seconds.values()]);
  return new Map(Object.entries(pairs).map(([first, counts]) => {
    const seen = sum(Object.values(counts));
    return [first, new Map([...seconds].map(([second, total]) => {
      const share = total / all;
      return [second, ((counts[second] ?? 0) + PRIOR_VOWEL_PAIRS * share) / (seen + PRIOR_VOWEL_PAIRS) / share];
    }))];
  }));
}

export interface VowelContext {
  readonly pos: FittedPos;
  readonly place: StressedPlace;
  readonly onset: readonly Phoneme[];
  readonly codaLength: number;
  readonly rootLength: RootLengthClass | undefined;
  /** The vowel straight before this one, when nothing separates them. */
  readonly previousVowel: string | undefined;
  readonly penalty: RepetitionPenalty | undefined;
}

export function createVowelSampler(tables: FittedEngineTables, { inventory, phonemeBySound, rimes }: Phonology, finalRimes: FinalRimes) {
  const classOf = (sound: string) => sound === "#" ? "edge" : `consonant:${phonemeBySound.get(sound)?.mannerOfArticulation}`;
  const supported = new Map(inventory.nucleus.map((phoneme) => [phoneme.sound, phoneme]));

  /** A position and stress at any onset. */
  const marginal = memo((place: string) => countsOf(Object.entries(tables.nucleusByOnsetStress)
    .flatMap(([key, rows]) => key.startsWith(`${place}|`) ? rows : [])));

  /**
   * P(vowel | the onset's last sound), leaning on the sound's class and then on
   * the position where counts are thin. `target` corrects it to the shares that
   * the syllable's stress and ending have.
   */
  function byLastSound(place: string, last: string, target?: Factors): Weights<string> {
    const counts = marginal(place);
    const total = sum([...counts.values()]);
    const denominator = total + BACKOFF * counts.size;
    const exact = tables.nucleusByOnsetStress[`${place}|${last}`] ?? [];
    const byClass = tables.nucleusByOnsetClassStress[`${place}|${classOf(last)}`] ?? [];
    const [exactCounts, classCounts, exactTotal, classTotal] = [countsOf(exact), countsOf(byClass), totalOf(exact), totalOf(byClass)];
    const lean = BACKOFF / (classTotal + BACKOFF) * (BACKOFF / (exactTotal + BACKOFF));
    const vowels = new Set([...counts.keys(), ...[...target ?? []].flatMap(([vowel, share]) => share > 0 && supported.has(vowel) ? [vowel] : [])]);
    return [...vowels].map((vowel): [string, number] => {
      const smoothed = ((counts.get(vowel) ?? 0) + BACKOFF) / denominator;
      const classShare = ((classCounts.get(vowel) ?? 0) + BACKOFF * smoothed) / (classTotal + BACKOFF);
      const share = ((exactCounts.get(vowel) ?? 0) + BACKOFF * classShare) / (exactTotal + BACKOFF);
      const wanted = target?.get(vowel);
      if (wanted === undefined) return [vowel, share];
      const base = (1 - lean) * (counts.get(vowel) ?? 0) / total + lean * smoothed;
      return [vowel, share * Math.max(wanted / base, MIN_FACTOR)];
    }).sort(([a, weight], [b, other]) => other - weight || a.localeCompare(b));
  }

  /** P(vowel | the whole onset) / P(vowel | its last sound), over the places where roots have the onset. */
  const onsetFactors = memo((key: string): Factors => {
    const [prior, onset] = key.split("|");
    const counts = tables.onsetVowels[onset];
    if (!counts) return new Map();
    const syllables = sum(Object.values(counts.places));
    const expected = countsOf(Object.entries(counts.places).flatMap(([place, count]) => {
      const rows = byLastSound(place, onset.split(" ").at(-1) ?? "#");
      const total = sum(rows.map(([, weight]) => weight));
      return rows.map(([outcome, weight]) => ({ outcome, weight: count / syllables * (weight / total) }));
    }));
    const smoothing = Number(prior);
    return new Map([...expected].map(([vowel, share]) =>
      [vowel, ((counts.vowels[vowel] ?? 0) + smoothing * share) / (syllables + smoothing) / share]));
  });

  const monosyllables = monosyllableShares(tables.rimeByPosStress["mono:P"]);
  const secondVowels = secondVowelFactors(tables.vowelPairs);
  const byCodaLength = memo((place: string) => codaLengthFactors(tables.rimeByPosStress[place]));

  function prepare({ pos, place, onset, codaLength, rootLength, previousVowel, penalty }: VowelContext) {
    const at = `${pos}:${place.level}`;
    const target = pos === "mono" ? monosyllables[codaLength ? "closed" : "open"] : place.vowels;
    const bucket = codaLengthIndex(codaLength);
    const factors: (Factors | undefined)[] = [
      bucket ? byCodaLength(at)[bucket - 1] : undefined,
      rootLength && finalRimes(rootLength, place.level).vowelFactors[bucket],
      onset.length ? onsetFactors(`${PRIOR_ONSET[pos === "mono" ? "mono" : "longer"]}|${soundsOf(onset)}`) : secondVowels.get(previousVowel ?? ""),
      penalty && new Map([[penalty.sound, penalty.multiplier]]),
    ];
    const rows = byLastSound(at, onset.at(-1)?.sound ?? "#", target);
    return distribution(rows.map(([vowel, weight]): [Phoneme | undefined, number] => [
      rimes.nucleusFitsOnset(vowel, onset) ? supported.get(vowel) : undefined,
      factors.reduce((product, factor) => product * (factor?.get(vowel) ?? 1), weight),
    ]));
  }

  const prepared = memo<StressedPlace, Map<string, ReturnType<typeof prepare>>>(() => new Map());
  return (context: VowelContext, rand: RNG): Phoneme => {
    const { pos, place, onset, codaLength, rootLength, previousVowel, penalty } = context;
    const key = `${pos}|${soundsOf(onset)}|${codaLengthIndex(codaLength)}|${rootLength}|${previousVowel}|${penalty?.sound}`;
    const known = prepared(place);
    let choices = known.get(key);
    if (!choices) known.set(key, choices = prepare(context));
    const vowel = drawAccepted(choices, rand, (option) => option !== undefined);
    if (!vowel) throw new Error(`No vowel can follow the onset /${soundsOf(onset)}/.`);
    return vowel;
  };
}

export type { FittedStressLetter };
