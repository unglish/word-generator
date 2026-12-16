/**
 * The pair chain model behind the pair bigram and pair trigram writers (#604 W4).
 *
 * It reads an aligned root as a chain of pairs, each a letter group with the
 * one or two sounds it spells, between a start and an end mark. The root's
 * last sound is keyed with its syllable's stress and the end (`k+$`, see
 * `rootEndSound`), so a pair that ends a root is counted apart. The chance of
 * a pair depends on the one pair before it (order 2) or the two before it
 * (order 3), Witten-Bell smoothed level by level. Order 2 backs off to the
 * pair's share of all pairs. Order 3 backs off from two pairs to the letter
 * before the last pair and that pair, then the last pair, then the last two
 * letters written, then the last letter, then the pair's share.
 * Given a root's sounds it draws a whole spelling at once, in proportion to
 * the chain's probability: a backward pass sums every way to finish the root
 * from each state, and a forward pass draws each pair with those sums, so an
 * early letter never strands a later sound. A pair that reads as another
 * sound before the next pair's first letter, as `c` for /k/ does before e,
 * i or y, has no chance there, so no root holds it. Given join odds, where
 * a two-sound pair can start, each draw's share of one pair against two
 * comes from them, and the chain still chooses the letters on each side.
 */
import type { SpellingPhone } from "../base-spelling.js";
import { startFittedSpelling, type FittedDraw } from "./fitted-spelling.js";
import type { JoinOdds, JoinSite } from "./fitted-pair-joins.js";
import { ROOT_EDGE, rootEndLookups, rootEndSound, type FittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import {
  deriveLetterLevels, historyLetters, lastLetters, letterPairKey, type LetterLevel,
} from "./fitted-pair-letter-levels.js";
import type { FittedPairTrigramTable } from "./fitted-pair-trigram-data.js";
import { initialSpellingPolicy, type InitialSpelling } from "./initial-spelling.js";
import type { Writer } from "./registry.js";

export interface FittedPairChainConfig {
  readonly table: FittedPairBigramTable;
  /** Two-pair histories. Present for order 3, absent for order 2. */
  readonly trigrams?: FittedPairTrigramTable;
  readonly initialSpellings?: readonly InitialSpelling[];
  /**
   * The spelling of each sound the generator can emit that no one-sound pair
   * in the table spells. A table pair always wins.
   */
  readonly fallback: Readonly<Record<string, string>>;
  /** Pairs that read as another sound before some letters. Absent: none. */
  readonly misread?: readonly MisreadPair[];
  /**
   * The chance that one pair spells two sounds, where a pair can. Absent:
   * the chain's own odds stand.
   */
  readonly joins?: JoinOdds;
}

/**
 * A one-sound pair that reads as another sound when the next pair starts
 * with one of `before`: `c` for /k/ before e, i or y, `c` for /s/ before a,
 * o or u.
 */
export interface MisreadPair {
  readonly letters: string;
  readonly sound: string;
  readonly before: readonly string[];
  /** Also forbid this pair at the end of the root (under end-keyed or plain lookups). */
  readonly atEnd?: boolean;
}

const NO_DRAW: FittedDraw = { weights: [], roll: 0 };
const NONE: readonly number[] = [];

const pairKey = (sounds: readonly string[]) => sounds.join(" ");

/** What follows one history: each follower's count, T(h) and c(h) + T(h). */
interface Followers {
  readonly counts: ReadonlyMap<number, number>;
  readonly types: number;
  readonly denominator: number;
}

/** Followers from each follower's count. */
function followersFrom(counts: ReadonlyMap<number, number>): Followers {
  let total = 0;
  for (const count of counts.values()) total += count;
  return { counts, types: counts.size, denominator: total + counts.size };
}

/** Followers from a flat `[pair, count, …]` list, adding each count to `unigram` when given. */
function followersOf(flat: readonly number[], unigram?: number[]): Followers {
  const counts = new Map<number, number>();
  for (let k = 0; k < flat.length; k += 2) {
    counts.set(flat[k], flat[k + 1]);
    if (unigram) unigram[flat[k]] += flat[k + 1];
  }
  return followersFrom(counts);
}

const letterLevel = (level: LetterLevel | undefined): ReadonlyMap<string, Followers> =>
  new Map([...level ?? []].map(([key, counts]) => [key, followersFrom(counts)]));

/** Witten-Bell, one level over `lower`: (c(h, w) + T(h)·lower) / (c(h) + T(h)). */
const smooth = (history: Followers, next: number, lower: number): number =>
  ((history.counts.get(next) ?? 0) + history.types * lower) / history.denominator;

const isSeen = (level: Followers | undefined): level is Followers => level !== undefined;

/**
 * At each sound where a two-sound pair can start, the join odds for the two
 * plain sounds and the sound after them. `undefined` where no pair can start
 * or the odds lack the two sounds.
 */
function joinSites(
  phones: readonly SpellingPhone[], doubles: readonly (readonly number[])[], joins: JoinOdds | undefined,
): (JoinSite | undefined)[] {
  return phones.map((phone, i) => {
    if (!joins || doubles[i].length === 0) return undefined;
    const after = phones[i + 2];
    return joins.at(phone.soundAtSpelling, phones[i + 1].soundAtSpelling,
      after && { sound: after.soundAtSpelling, vowel: after.segment === "nucleus" });
  });
}

/**
 * Build a pair chain writer. Order 2 when `trigrams` is absent, order 3 when
 * it is present; both share every part but the levels order 3 adds.
 */
export function createFittedPairChainWriter(id: string, config: FittedPairChainConfig): Writer {
  const { table, trigrams, fallback, misread = [], joins, initialSpellings } = config;
  const initial = trigrams && initialSpellings && initialSpellingPolicy(table, trigrams, initialSpellings);
  const letters: string[] = [];
  const widths: number[] = [];
  const startingWith = new Map<string, number[]>();
  for (const [index, entry] of table.pairs.entries()) {
    const [group, ...sounds] = entry.split(" ");
    letters.push(group);
    widths.push(sounds.length);
    if (index === ROOT_EDGE) continue;
    const key = pairKey(sounds);
    if (!startingWith.has(key)) startingWith.set(key, []);
    startingWith.get(key)!.push(index);
  }
  // A sound no one-sound pair spells takes the fallback, as a pair with nothing seen before or after it.
  const fallbackSounds = Object.entries(fallback).filter(([sound]) => !startingWith.has(sound));
  const stride = table.pairs.length + fallbackSounds.length;

  // Each pair's unigram count is how often it follows anything, the end mark included.
  const unigram = new Array<number>(table.pairs.length).fill(0);
  const pairLevel = table.follows.map((flat) => followersOf(flat, unigram));
  const tokens = unigram.reduce((sum, count) => sum + count, 0);
  const unigramShare = unigram.map((count) => count / tokens);
  for (const [sound, group] of fallbackSounds) {
    startingWith.set(sound, [letters.length]);
    letters.push(group);
    widths.push(1);
    unigramShare.push(1 / tokens);
  }
  const lettersOf = (pair: number) => letters[pair];
  /** For each pair, the first letters of a next pair that would misread it. */
  const misreadBefore = letters.map(() => new Set<string>());
  /** Pairs forbidden at the end of a root (`ch` for /k/, #536). */
  const misreadAtEnd = new Uint8Array(letters.length);
  for (const { letters: group, sound, before, atEnd } of misread) {
    const index = table.pairs.indexOf(`${group} ${sound}`);
    if (index > ROOT_EDGE) for (const letter of before) misreadBefore[index].add(letter);
    if (atEnd) {
      for (const key of new Set([sound, ...rootEndLookups(sound, true), ...rootEndLookups(sound, false)])) {
        const endIndex = table.pairs.indexOf(`${group} ${key}`);
        if (endIndex > ROOT_EDGE) misreadAtEnd[endIndex] = 1;
      }
    }
  }
  /** Whether `next` would make `last` read as another sound. The edge has no letters, so it never does. */
  const misreads = (last: number, next: number): boolean => misreadBefore[last].has(letters[next][0]);
  /** What follows a pair; a fallback pair was never seen before anything. */
  const afterPair = (pair: number): Followers | undefined => pair < pairLevel.length ? pairLevel[pair] : undefined;

  // The two-pair level, keyed `before · stride + last`, and the letter levels below it, summed from it and `table`.
  const twoPairLevel = new Map<number, Followers>();
  if (trigrams) {
    for (let k = 0; k < trigrams.histories.length; k += 2) {
      twoPairLevel.set(trigrams.histories[k] * stride + trigrams.histories[k + 1], followersOf(trigrams.follows[k / 2]));
    }
  }
  const derived = trigrams && deriveLetterLevels(table, trigrams, lettersOf);
  const letterAndPairLevel = letterLevel(derived?.letterAndPair);
  const lastTwoLevel = letterLevel(derived?.lastTwoLetters);
  const lastLetterLevel = letterLevel(derived?.lastLetter);

  /**
   * The levels below two pairs that a draw after `last`, and `before` when
   * there is one, backs off through, lowest first. A history the table never
   * saw passes the level below it through, so it is left out.
   */
  const contextLevels = (before: number | undefined, last: number): readonly Followers[] => {
    if (!trigrams) return [afterPair(last)].filter(isSeen);
    return [
      lastLetterLevel.get(lastLetters(before, last, 1, lettersOf)),
      lastTwoLevel.get(lastLetters(before, last, 2, lettersOf)),
      afterPair(last),
      before === undefined ? undefined : letterAndPairLevel.get(letterPairKey(before, last, lettersOf)),
    ].filter(isSeen);
  };
  /**
   * The levels depend on the last pair and, for order 3, the last letter
   * before it: letter groups are never empty, so two pairs before that end in
   * the same letter give the same levels. Each such context, numbered
   * `letter · stride + last` (the edge's own number at a root's start), is
   * looked up once. Contexts whose seen levels are the same share one list,
   * so a root's states can be grouped by list.
   */
  const lastLetter = letters.map((_, pair) => historyLetters(pair, lettersOf).slice(-1));
  const finalLetter = lastLetter.map((letter) => letter.charCodeAt(0));
  const levelNumbers = new Map<Followers, number>();
  const sameLevels = new Map<string, readonly Followers[]>();
  const contextCache = new Map<number, readonly Followers[]>();
  const levelsOf = (before: number | undefined, last: number): readonly Followers[] => {
    const context = before === undefined ? last : (finalLetter[before] + 1) * stride + last;
    let levels = contextCache.get(context);
    if (!levels) {
      const found = contextLevels(before, last);
      const key = found.map((level) => {
        if (!levelNumbers.has(level)) levelNumbers.set(level, levelNumbers.size);
        return levelNumbers.get(level)!;
      }).join(" ");
      if (!sameLevels.has(key)) sameLevels.set(key, found);
      levels = sameLevels.get(key)!;
      contextCache.set(context, levels);
    }
    return levels;
  };
  /** `lower` smoothed up through `levels` from `from` on. */
  const smoothUp = (levels: readonly Followers[], from: number, to: number, next: number, lower: number): number => {
    let chance = lower;
    for (let level = from; level < to; level++) chance = smooth(levels[level], next, chance);
    return chance;
  };
  /** P(w) smoothed up through `levels`. */
  const probability = (levels: readonly Followers[], next: number): number =>
    smoothUp(levels, 0, levels.length, next, unigramShare[next]);
  /** How many of their lowest levels `a` and `b` share, up to `most`. */
  const sharedLevels = (a: readonly Followers[], b: readonly Followers[], most: number): number => {
    let shared = 0;
    while (shared < most && shared < b.length && a[shared] === b[shared]) shared++;
    return shared;
  };

  const single = (sound: string): readonly number[] => {
    const found = startingWith.get(sound);
    if (!found) throw new Error(`Writer "${id}" has no spelling for /${sound}/.`);
    return found;
  };
  /** The one-sound pairs for a root's last sound: those of the first of its lookups the table has. */
  const lastSingle = (sound: string, stressed: boolean): readonly number[] => {
    for (const key of rootEndLookups(sound, stressed)) {
      const found = startingWith.get(key);
      if (found) return found;
    }
    return single(sound);
  };
  const double = (first: string, second: string): readonly number[] => startingWith.get(`${first} ${second}`) ?? [];

  return {
    id,
    write: ({ syllables, rand, trace, acceptsLength }) => {
      const spelling = startFittedSpelling(syllables, trace);
      const { phones } = spelling;
      const n = phones.length;
      // The last sound is keyed with its syllable's stress and the end, as the tables were fitted. A two-sound
      // pair that ends the root is looked up under that key alone.
      const stressed = n > 0 && !!syllables[phones[n - 1].syllableIndex].stress;
      const sounds = phones.map((phone, i) => i === n - 1 ? rootEndSound(phone.soundAtSpelling, stressed) : phone.soundAtSpelling);
      const singles = phones.map((phone, i) => i === n - 1 ? lastSingle(phone.soundAtSpelling, stressed) : single(phone.soundAtSpelling));
      const doubles = sounds.map((sound, i) => i + 1 < n ? double(sound, sounds[i + 1]) : NONE);
      const joinAt = joinSites(phones, doubles, joins);

      // A slot is a pair that can stand just before sound i: one-sound pairs first, then two-sound pairs.
      // A state is a slot and, for order 3, a slot before it. An option is a pair that can spell sound i onward.
      let options = 0;
      let widest = 1;
      for (let i = 0; i < n; i++) {
        options += singles[i].length + doubles[i].length;
        widest = Math.max(widest, singles[i].length + doubles[i].length);
      }
      const slots = options + 1;
      const slotStart = new Int32Array(n + 2);
      const slotPair = new Int32Array(slots);
      /** The first slot and slot count of the position a slot's pair starts at; the edge at position 0 has one, unseen. */
      const beforeStart = new Int32Array(slots);
      const beforeCount = new Int32Array(slots);
      const stateStart = new Int32Array(slots + 1);
      const optionStart = new Int32Array(n + 1);
      const optionPair = new Int32Array(options);
      const optionSlot = new Int32Array(options);

      for (let i = 0; i <= n; i++) {
        slotStart[i + 1] = slotStart[i] + (i === 0 ? 1 : singles[i - 1].length + (i >= 2 ? doubles[i - 2].length : 0));
      }
      for (let i = 0; i <= n; i++) {
        const ones = i === 0 ? 0 : singles[i - 1].length;
        for (let s = slotStart[i]; s < slotStart[i + 1]; s++) {
          const k = s - slotStart[i];
          slotPair[s] = i === 0 ? ROOT_EDGE : k < ones ? singles[i - 1][k] : doubles[i - 2][k - ones];
          const from = i === 0 ? -1 : k < ones ? i - 1 : i - 2;
          beforeStart[s] = from < 0 ? 0 : slotStart[from];
          beforeCount[s] = from < 0 || !trigrams ? 1 : slotStart[from + 1] - slotStart[from];
          stateStart[s + 1] = stateStart[s] + beforeCount[s];
        }
      }
      for (let i = 0; i < n; i++) {
        const ones = singles[i].length;
        let o = optionStart[i];
        // A one-sound pair at i is the same-numbered slot at i + 1; a two-sound pair follows the one-sound pairs at i + 2.
        for (let k = 0; k < ones; k++, o++) {
          optionPair[o] = singles[i][k];
          optionSlot[o] = slotStart[i + 1] + k;
        }
        for (let k = 0; k < doubles[i].length; k++, o++) {
          optionPair[o] = doubles[i][k];
          optionSlot[o] = slotStart[i + 2] + singles[i + 1].length + k;
        }
        optionStart[i + 1] = o;
      }
      const states = stateStart[slots];
      /**
       * Each state's two-pair level, if the table saw it, and its context:
       * the levels below. States of a slot with the same levels share a
       * context, so the backward pass smooths it once.
       */
      const twoPair: (Followers | undefined)[] = new Array(states);
      const stateContext = new Int32Array(states);
      const contexts: (readonly Followers[])[] = [];
      const contextStart = new Int32Array(slots + 1);
      let mostContexts = 1;
      for (let s = 0; s < slots; s++) {
        contextStart[s] = contexts.length;
        for (let a = 0; a < beforeCount[s]; a++) {
          const state = stateStart[s] + a;
          const before = s === 0 || !trigrams ? undefined : slotPair[beforeStart[s] + a];
          if (before !== undefined) twoPair[state] = twoPairLevel.get(before * stride + slotPair[s]);
          const levels = levelsOf(before, slotPair[s]);
          let c = contextStart[s];
          while (c < contexts.length && contexts[c] !== levels) c++;
          if (c === contexts.length) contexts.push(levels);
          stateContext[state] = c;
        }
        mostContexts = Math.max(mostContexts, contexts.length - contextStart[s]);
      }
      contextStart[slots] = contexts.length;
      /** The chance of `next` from `state`: its context, then its two-pair level if seen. */
      const chance = (state: number, next: number): number => {
        const lower = probability(contexts[stateContext[state]], next);
        const top = twoPair[state];
        return top ? smooth(top, next, lower) : lower;
      };
      /** finish[state]: the probability of every way to spell the rest of the root and end, from that state. */
      const finish = new Float64Array(states);
      /**
       * For one slot: each option's chance under the levels all its contexts
       * share, then under each context, and the sum each context leads to.
       */
      const common = new Float64Array(widest);
      const lower = new Float64Array(mostContexts * widest);
      /** For one slot: the finish each option leads to, or 0 where the option would misread the slot's pair. */
      const ahead = new Float64Array(widest);
      const shorter = new Float64Array(mostContexts);
      const weights = new Float64Array(widest);
      /** The state an option at sound i leads to from slot `from` there: the option's slot, after `from`. */
      const nextState = (i: number, o: number, from: number) =>
        stateStart[optionSlot[o]] + (trigrams ? from - slotStart[i] : 0);

      let hasBlockedEnd = false;
      let hasAllowedEnd = false;
      for (let s = slotStart[n]; s < slotStart[n + 1]; s++) {
        if (misreadAtEnd[slotPair[s]]) hasBlockedEnd = true;
        else hasAllowedEnd = true;
      }
      const computeFinish = (enforceEnd: boolean) => {
        for (let s = slotStart[n]; s < slotStart[n + 1]; s++) {
          const blocked = enforceEnd && misreadAtEnd[slotPair[s]] === 1;
          for (let state = stateStart[s]; state < stateStart[s + 1]; state++) {
            finish[state] = blocked ? 0 : chance(state, ROOT_EDGE);
          }
        }
        for (let i = n - 1; i >= 0; i--) {
          const first = optionStart[i];
          const count = optionStart[i + 1] - first;
          for (let s = slotStart[i]; s < slotStart[i + 1]; s++) {
            for (let k = 0; k < count; k++) {
              ahead[k] = misreads(slotPair[s], optionPair[first + k]) ? 0 : finish[nextState(i, first + k, s)];
            }
            const firstLevels = contexts[contextStart[s]];
            let shared = firstLevels.length;
            for (let c = contextStart[s] + 1; c < contextStart[s + 1]; c++) shared = sharedLevels(firstLevels, contexts[c], shared);
            for (let k = 0; k < count; k++) common[k] = smoothUp(firstLevels, 0, shared, optionPair[first + k], unigramShare[optionPair[first + k]]);
            for (let c = contextStart[s]; c < contextStart[s + 1]; c++) {
              const row = (c - contextStart[s]) * widest;
              const levels = contexts[c];
              let sum = 0;
              for (let k = 0; k < count; k++) {
                lower[row + k] = smoothUp(levels, shared, levels.length, optionPair[first + k], common[k]);
                sum += lower[row + k] * ahead[k];
              }
              shorter[c - contextStart[s]] = sum;
            }
            for (let state = stateStart[s]; state < stateStart[s + 1]; state++) {
              const c = stateContext[state] - contextStart[s];
              const top = twoPair[state];
              if (!top) {
                finish[state] = shorter[c];
                continue;
              }
              let sum = 0;
              for (let k = 0; k < count; k++) {
                sum += smooth(top, optionPair[first + k], lower[c * widest + k]) * ahead[k];
              }
              finish[state] = sum;
            }
          }
        }
      };

      const enforceEnd = hasBlockedEnd && hasAllowedEnd;
      computeFinish(enforceEnd);
      if (enforceEnd && !(finish[0] > 0)) {
        // Every allowed ending was unreachable under preceding misread rules; relax atEnd rather than dividing by 0.
        computeFinish(false);
      }
      if (n > 0 && !(finish[0] > 0)) {
        const ipa = phones.map((phone) => phone.soundAtSpelling).join(" ");
        throw new Error(`Writer "${id}" has no valid spelling for /${ipa}/ under its misread rules.`);
      }

      // Both paths use the same spell stream, indexed by draw (a pair can cover two phones).
      // Defer the ledger and trace until the final path is known.
      const rolls: number[] = [];
      const drawPath = (limitInitial: boolean) => {
        const pairs: number[] = [];
        const draws: FittedDraw[] | undefined = trace ? [] : undefined;
        let length = 0;
        let slot = 0;
        let state = 0;
        for (let i = 0; i < n;) {
          const first = optionStart[i];
          const count = optionStart[i + 1] - first;
          const ones = singles[i].length;
          let total = 0;
          let joined = 0;
          for (let k = 0; k < count; k++) {
            const reads = !misreads(slotPair[slot], optionPair[first + k]);
            weights[k] = reads ? chance(state, optionPair[first + k]) * finish[nextState(i, first + k, slot)] : 0;
            total += weights[k];
            if (k >= ones) joined += weights[k];
          }
          if (i === 0 && limitInitial) {
            initial?.limit(sounds[1], singles[0], weights, total - joined, pair => chance(0, pair));
          }
          // Where the join odds apply and both sides have a chance, they share the draw out between one pair and
          // two. Each side's weights keep their proportions and the total stays, so the sums behind it stand.
          const site = joinAt[i];
          if (site && joined > 0 && joined < total) {
            const own = joined / total;
            const join = site(lastLetter[slotPair[slot]], own);
            if (join !== own) {
              const scaleJoined = join / own;
              const scaleSplit = (1 - join) / (1 - own);
              total = 0;
              for (let k = 0; k < count; k++) {
                weights[k] *= k < ones ? scaleSplit : scaleJoined;
                total += weights[k];
              }
            }
          }
          const roll = (rolls[pairs.length] ??= rand()) * total;
          let chosen = 0;
          for (let bound = weights[0]; roll >= bound && chosen < count - 1;) bound += weights[++chosen];
          const pair = optionPair[first + chosen];
          pairs.push(pair);
          length += letters[pair].length;
          if (draws) draws.push({
            weights: Array.from({ length: count }, (_, k) => [letters[optionPair[first + k]], weights[k] / total] as const),
            roll: roll / total,
          });
          state = nextState(i, first + chosen, slot);
          slot = optionSlot[first + chosen];
          i += widths[pair];
        }
        return { pairs, length, draws };
      };

      let path = drawPath(false);
      const first = path.pairs[0];
      // Both spellings must pass on this attempt. A rejected proposal or a
      // fallback therefore keeps its original spelling and score.
      if (initial && acceptsLength && n > 1 && initial.canReplace(first, sounds[1]) && acceptsLength(path.length)) {
        const alternative = drawPath(true);
        const group = letters[alternative.pairs[0]];
        const prefix = (group + (letters[alternative.pairs[1]] ?? "")).slice(0, 2);
        if (initial.supports(first, sounds[1], group, prefix) && acceptsLength(alternative.length)) {
          path = alternative;
        }
      }
      let phone = 0;
      for (let k = 0; k < path.pairs.length; k++) {
        const pair = path.pairs[k];
        spelling.append(phones[phone], letters[pair], path.draws?.[k] ?? NO_DRAW, widths[pair] === 2 ? phones[phone + 1] : undefined);
        phone += widths[pair];
      }
      return spelling.finish();
    },
  };
}
