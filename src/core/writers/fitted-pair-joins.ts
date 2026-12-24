/**
 * The join odds the pair trigram reads where two sounds can be spelled with
 * one pair (#604 W5): the chance that one pair spells them, as `x` spells
 * /k s/, against a one-sound pair followed by the second sound.
 *
 * The chain's own odds there compare one rare pair with a common one-sound
 * pair, and every backoff level discounts the rare pair again: `pe` saw /k/
 * 46 times and `x` never, so the chain wrote `x` after `e` far less often
 * than the dictionary does. The join table counts only that decision, so
 * which sound follows the first one no longer leaks into it.
 *
 * The chance is Witten-Bell smoothed over three levels, as the chain is:
 * the last letter written with the sound after the two, then that letter
 * with what follows (a vowel, a consonant or the root's end), then the
 * letter's class with what follows. Below them is the chain's own chance at
 * that draw. A context the table never saw passes the level below it
 * through, so where the table saw nothing the chain's odds stand, and the
 * root's end never lends its counts to the inside of a root.
 *
 * A letter the table saw often and joined at most once gets no chance at
 * all (`neverJoins`), so its class cannot lend it a spelling English does
 * not use there.
 */
import type { FittedPairJoinTable, JoinAfter, JoinCounts } from "./fitted-pair-join-data.js";
import { joinBefore, joinContext, joinFollows } from "./fitted-pair-join-data.js";

/**
 * The chance that one pair spells the two sounds of one place in a root,
 * after `letter`, the last letter written (`^` at the root's start), where
 * the chain's own chance of one pair is `own`.
 */
export type JoinSite = (letter: string, own: number) => number;

export interface JoinOdds {
  /**
   * The odds for `first` and `second` with `after` next (`undefined` at
   * the root's end), or `undefined` when the table has no pair for the two
   * sounds.
   */
  at(first: string, second: string, after: JoinAfter | undefined): JoinSite | undefined;
}

/** Joined and split counts, summed. */
interface Tally { joined: number; split: number }

/**
 * Witten-Bell on the two outcomes, one level over `lower`:
 * (c(h, joined) + T(h)·lower) / (c(h) + T(h)), with T(h) the number of the
 * two outcomes h saw. A history never seen passes `lower` through.
 */
export function smoothJoin(tally: Tally | undefined, lower: number): number {
  if (!tally) return lower;
  const { joined, split } = tally;
  const types = (joined > 0 ? 1 : 0) + (split > 0 ? 1 : 0);
  return types === 0 ? lower : (joined + types * lower) / (joined + split + types);
}

/**
 * The fewest splits after a letter that count as plenty of evidence. For
 * English /ə l/ the letters fall far to either side: `h` has 46 splits and
 * `w`, the next with no more than one join, has 7.
 */
const MIN_SPLITS_TO_RULE_OUT = 20;

/**
 * Whether the table shows that a letter does not take one pair for the two
 * sounds: many splits after it, and one join or none. One join is no
 * evidence, as in the fit: `r` before `le` is in *gnarled* alone, against
 * 135 splits, yet with the odds of `b` and `t` lent by their shared class it
 * wrote `fogrled`.
 */
const neverJoins = ({ joined, split }: Tally): boolean => joined <= 1 && split >= MIN_SPLITS_TO_RULE_OUT;

/** The counts of one pair of sounds at each level, keyed as the level reads a context. */
interface WindowLevels {
  /** The last letter and the sound after: `joinContext`. */
  readonly context: Map<string, Tally>;
  /** The last letter and what follows. */
  readonly letter: Map<string, Tally>;
  /** The last letter's class and what follows. */
  readonly letterClass: Map<string, Tally>;
  /** The last letters that never take one pair, whatever follows: `neverJoins`. */
  readonly ruledOut: ReadonlySet<string>;
}

function add(level: Map<string, Tally>, key: string, [joined, split]: JoinCounts): void {
  const tally = level.get(key) ?? { joined: 0, split: 0 };
  tally.joined += joined;
  tally.split += split;
  level.set(key, tally);
}

/** Every level of one pair of sounds, summed from its contexts. */
function windowLevels(contexts: Readonly<Record<string, JoinCounts>>): WindowLevels {
  const levels = { context: new Map<string, Tally>(), letter: new Map<string, Tally>(), letterClass: new Map<string, Tally>() };
  const anywhere = new Map<string, Tally>();
  for (const [context, counts] of Object.entries(contexts)) {
    const [letter, follows] = context.split(" ");
    add(levels.context, context, counts);
    add(levels.letter, `${letter} ${follows}`, counts);
    add(levels.letterClass, `${joinBefore(letter)} ${follows}`, counts);
    add(anywhere, letter, counts);
  }
  return { ...levels, ruledOut: new Set([...anywhere].filter(([, tally]) => neverJoins(tally)).map(([letter]) => letter)) };
}

/** The join odds of `table`, its levels summed once. */
export function createJoinOdds(table: FittedPairJoinTable): JoinOdds {
  const windows = new Map(Object.entries(table.windows).map(([window, contexts]) => [window, windowLevels(contexts)]));
  return {
    at(first, second, after) {
      const levels = windows.get(`${first} ${second}`);
      if (!levels) return undefined;
      const follows = joinFollows(after);
      return (letter, own) => {
        if (levels.ruledOut.has(letter)) return 0;
        const byClass = smoothJoin(levels.letterClass.get(`${joinBefore(letter)} ${follows}`), own);
        const byLetter = smoothJoin(levels.letter.get(`${letter} ${follows}`), byClass);
        // At the root's end nothing comes after, so the letter's level is the context.
        return after ? smoothJoin(levels.context.get(joinContext(letter, after)), byLetter) : byLetter;
      };
    },
  };
}
