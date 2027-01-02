/** Spells a root the way dictionary roots spell their sounds, drawing each letter group from the chain of pairs. */
import type { FittedSpellingConfig } from "../../config/language.js";
import type { Syllable } from "../../types.js";
import { memo } from "../../utils/memo.js";
import { ROOT_EDGE, rootEndLookups, rootEndSound, type FittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import { createInitialSpelling } from "./initial-spelling.js";
import { createJoinOdds } from "./join-odds.js";
import { createMisreads } from "./misreads.js";
import { createPairChain, smooth, type Chances, type Follows, type Pair, type Spellings } from "./pair-chain.js";
import { phonesOf, type Phone, type Writer, type WriterInput } from "./writer.js";

/** The ways to spell the next sound alone, then those to spell it together with the one after it, if there are any. */
type Options = readonly [singles: Spellings, ...joined: Spellings[]];

interface Choice {
  readonly pair: Pair;
  readonly weights: readonly (readonly [letters: string, weight: number])[];
  readonly roll: number;
}

/** Some of the ways to go on, and the chance to finish the root after each. */
interface Part {
  readonly spellings: Spellings;
  readonly values: readonly number[];
}

/** The option that a roll from 0 to 1 lands on. */
function pick(weights: readonly number[], roll: number): number {
  const target = roll * weights.reduce((sum, weight) => sum + weight, 0);
  let chosen = 0;
  for (let bound = weights[0]; target >= bound && chosen < weights.length - 1;) bound += weights[++chosen];
  return chosen;
}

/**
 * A word of one vowel. Single letters are fragments of longer words there, except
 * the ones English licenses, such as *a* and *I*, which take their own share.
 */
function spellOneVowel({ weights, roll }: Choice, licensed: { letter: string; share: number } | undefined): Pick<Choice, "weights" | "roll"> & { letters: string } | undefined {
  const longer = weights.filter(([letters]) => letters.length > 1);
  const mass = longer.reduce((sum, [, weight]) => sum + weight, 0);
  const own = licensed ? [[licensed.letter, mass ? licensed.share : 1] as const] : [];
  const options = [...own, ...longer.map(([letters, weight]) => [letters, weight * (1 - (licensed?.share ?? 0)) / mass] as const)];
  if (!options.length) return undefined;
  return { letters: options[pick(options.map(([, weight]) => weight), roll)][0], weights: options, roll };
}

/** Spellings for the sounds that no dictionary root has. */
function fallbackSpellings(table: FittedPairBigramTable, sounds: readonly string[], spellings: Readonly<Record<string, string>> = {}) {
  const spelled = new Set(table.pairs.slice(ROOT_EDGE + 1).map((pair) => pair.split(" ").slice(1).join(" ")));
  return Object.fromEntries(sounds.filter((sound) => !spelled.has(sound)).map((sound) => {
    if (!spellings[sound]) throw new Error(`Neither fittedSpellings nor fallbackSpellings spells /${sound}/.`);
    return [sound, spellings[sound]];
  }));
}

export function createFittedWriter(config: FittedSpellingConfig, sounds: readonly string[]): Writer {
  const { fittedSpellings, oneLetterWords = {}, wordStartOnly = [], initialSpellings = [] } = config;
  const { bigrams, trigrams, joins } = fittedSpellings;
  const misreads = createMisreads(config.misreadings ?? [], bigrams);
  const chain = createPairChain(bigrams, trigrams, fallbackSpellings(bigrams, sounds, config.fallbackSpellings));
  const initial = createInitialSpelling(fittedSpellings, initialSpellings);
  const joinOdds = createJoinOdds(joins);
  const startsWordOnly = ({ letters, key }: Pair) => wordStartOnly.some((rule) => rule.letters === letters && rule.sound === key.replace(/[+-]\$$/, ""));

  const keyOf = (phones: readonly Phone[], i: number, stressed: boolean): string =>
    i === phones.length - 1 ? rootEndSound(phones[i].sound, stressed) : phones[i].sound;
  function optionsOf(phones: readonly Phone[], stressed: boolean): readonly Options[] {
    const last = phones.length - 1;
    return phones.map(({ sound }, i) => {
      const keys = i === last ? rootEndLookups(sound, stressed) : [sound];
      const singles = keys.map((key) => chain.spellings.get(key)).find((spellings) => spellings !== undefined);
      if (!singles) throw new Error(`The writer has no spelling for /${sound}/.`);
      const joined = i < last ? chain.spellings.get(`${sound} ${keyOf(phones, i + 1, stressed)}`) : undefined;
      return joined ? [singles, joined] : [singles];
    });
  }

  /** The spellings, by index, that misread right after a pair. */
  const misreadAfter = memo((last: Pair) => {
    const isMisread = misreads.afterPair(last);
    const known: (readonly number[] | undefined)[] = [];
    return ({ id, pairs }: Spellings): readonly number[] => known[id] ??= pairs.flatMap((pair, i) => isMisread(pair) ? [i] : []);
  });

  /** Works out the chance to spell the rest of a root from each place in it, by the pairs before that place. */
  function createFinisher(phones: readonly Phone[], options: readonly Options[], allowsEnd: (last: Pair) => boolean) {
    const places = options.map(() => new Map<Pair, readonly Part[]>());
    /** The chance to finish after each way to go on from a pair that ends in this letter. */
    const afterLetter = options.map((ways, at) => memo((letter: string) => ways.map(({ pairs }) =>
      pairs.map((pair) => finish(at + pair.width, chain.afterLetter(letter, pair), pair)))));

    /** The chance to finish after each way to go on from `last`, without that way's own chance. */
    function partsAt(at: number, last: Pair): readonly Part[] {
      const known = places[at].get(last);
      if (known) return known;
      const parts = misreads.beforeSound(last, phones, at)
        ? options[at].map((spellings) => ({ spellings, values: spellings.pairs.map(() => 0) }))
        : afterLetter[at](last.lastLetter).map((chances, part): Part => {
          const spellings = options[at][part];
          const values = [...chances];
          for (const { last: pair, follows } of chain.afterPair(last, spellings)) {
            const i = pair.place - spellings.from;
            values[i] = smooth(follows, values[i], countFinishes(at + pair.width, follows, pair));
          }
          for (const i of misreadAfter(last)(spellings)) values[i] = 0;
          return { spellings, values };
        });
      places[at].set(last, parts);
      return parts;
    }
    /** How many of the counted pairs finish the root, each by its chance to. */
    function countFinishes(at: number, { counts }: Follows, last: Pair): number {
      if (at === phones.length) return allowsEnd(last) ? counts.find(([place]) => place === chain.edge.place)?.[1] ?? 0 : 0;
      let sum = 0;
      for (const { spellings: { from }, values } of partsAt(at, last)) {
        for (const [place, n] of counts) if (place >= from && place < from + values.length) sum += n * values[place - from];
      }
      return sum;
    }
    function finish(at: number, chances: Chances, last: Pair): number {
      if (at === phones.length) return allowsEnd(last) ? chances[chain.edge.place] : 0;
      let chance = 0;
      for (const { spellings: { from }, values } of partsAt(at, last)) {
        for (let i = 0; i < values.length; i++) chance += chances[from + i] * values[i];
      }
      return chance;
    }
    return { canFinish: finish(0, chain.start, chain.edge) > 0, partsAt };
  }

  function spellRoot({ syllables, rand, prefixed, suffixed, onTarget }: WriterInput, phones: readonly Phone[]): readonly Choice[] {
    const stressed = syllables[syllables.length - 1].stress !== undefined;
    const options = optionsOf(phones, stressed);
    let finisher = createFinisher(phones, options, (last) => !misreads.atEnd(last));
    // A root whose every spelling would be misread at its end is spelled all the same.
    if (!finisher.canFinish) finisher = createFinisher(phones, options, () => true);
    if (!finisher.canFinish) throw new Error(`The writer has no spelling for /${phones.map(({ sound }) => sound).join(" ")}/ that reads right.`);
    const opening = { singles: options[0][0].pairs, next: phones.length > 1 ? keyOf(phones, 1, stressed) : "", oneSyllable: syllables.length === 1 };

    const rolls: number[] = [];
    function drawPath(capUnseen: boolean): Choice[] {
      const path: Choice[] = [];
      let next = chain.start;
      let both: Follows | undefined;
      let last = chain.edge;
      for (let at = 0; at < phones.length;) {
        const parts = finisher.partsAt(at, last);
        const all = parts.flatMap(({ spellings }) => spellings.pairs);
        const chances = all.map(({ place }) =>
          both ? smooth(both, next[place], both.counts.find(([counted]) => counted === place)?.[1] ?? 0) : next[place]);
        const weights = parts.flatMap(({ values }) => values).map((value, i) => at === 0 && prefixed && startsWordOnly(all[i]) ? 0 : chances[i] * value);
        if (at === 0) {
          if (capUnseen) initial.capUnseen(weights, opening, chances);
          initial.capByLength(weights, opening);
        }
        if (parts.length > 1) balanceJoin(weights, parts[0].spellings.pairs.length, phones, at, last.lastLetter);
        const roll = rolls[path.length] ??= rand();
        const chosen = pick(weights, roll);
        const total = weights.reduce((sum, weight) => sum + weight, 0);
        if (!(total > 0)) throw new Error(`No spelling of /${phones.map(({ sound }) => sound).join(" ")}/ can follow a prefix. See spelling.wordStartOnly.`);
        path.push({ pair: all[chosen], weights: all.map(({ letters }, i) => [letters, weights[i] / total]), roll });
        const pair = all[chosen];
        both = parts.flatMap(({ spellings }) => chain.afterPair(last, spellings)).find((known) => known.last === pair)?.follows;
        next = chain.afterLetter(last.lastLetter, pair);
        last = pair;
        at += pair.width;
      }
      return path;
    }

    const path = drawPath(false);
    if (phones.length === 1 && phones[0].position === "nucleus" && !prefixed && !suffixed) {
      const licensed: { letter: string; share: number } | undefined = oneLetterWords[phones[0].sound];
      const whole = licensed && !onTarget ? undefined : spellOneVowel(path[0], licensed);
      return whole ? [{ ...whole, pair: { ...path[0].pair, letters: whole.letters } }] : path;
    }
    if (!onTarget || !initial.isDoubtful(path[0].pair, opening.next)) return path;
    const other = drawPath(true);
    return initial.canReplace(path[0].pair, opening.next, other.map(({ pair }) => pair.letters)) ? other : path;
  }

  /** Give the spellings of two sounds at once as much of the whole as dictionary roots give them here. */
  function balanceJoin(weights: number[], singles: number, phones: readonly Phone[], at: number, letter: string): void {
    const after: Phone | undefined = phones[at + 2];
    const odds = joinOdds.get(`${phones[at].sound} ${phones[at + 1].sound}`);
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    const own = weights.slice(singles).reduce((sum, weight) => sum + weight, 0) / total;
    if (!odds || !(own > 0 && own < 1)) return;
    const join = odds(letter, after && { sound: after.sound, vowel: after.position === "nucleus" }, own);
    weights.forEach((weight, i) => { weights[i] = weight * (i < singles ? (1 - join) / (1 - own) : join / own); });
  }

  /** The letter groups for each sound, with the sound that the second half of a group spells. */
  const groups = new Map<string, { letters: string; second: string | undefined }[]>();
  for (const [key, { pairs }] of chain.spellings) {
    const [first, second] = key.split(" ").map((sound) => sound.replace(/[+-]\$$/, ""));
    groups.set(first, [...groups.get(first) ?? [], ...pairs.map(({ letters }) => ({ letters, second }))]);
  }
  for (const [sound, { letter }] of Object.entries(oneLetterWords)) groups.get(sound)?.push({ letters: letter, second: undefined });
  const spells = (root: readonly string[], word: string): boolean => root.length === 0 ? word === ""
    : (groups.get(root[0]) ?? []).some(({ letters, second }) => word.startsWith(letters) && (second === undefined || second === root[1])
      && spells(root.slice(second === undefined ? 1 : 2), word.slice(letters.length)));

  return {
    scope: "root",
    write(input) {
      const phones = phonesOf(input.syllables);
      const letters = phones.map(() => "");
      const { trace } = input;
      if (trace) trace.graphemeSelections = phones.map(({ sound, position, syllableIndex }, index) => ({ index, phoneme: sound, position, syllableIndex, weights: [], roll: 0, emitted: "" }));
      let at = 0;
      for (const { pair, weights, roll } of spellRoot(input, phones)) {
        letters[at] = pair.letters;
        if (trace) Object.assign(trace.graphemeSelections[at], { weights, roll, emitted: pair.letters });
        at += pair.width;
      }
      return letters;
    },
    couldWrite: (root: readonly Syllable[], words) => {
      const rootSounds = phonesOf(root).map(({ sound }) => sound);
      return words.some((word) => spells(rootSounds, word));
    },
  };
}

