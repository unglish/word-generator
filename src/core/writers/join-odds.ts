/**
 * How often one letter group spells two sounds, as `x` spells "ks". The chain
 * compares one rare group with a common one there and discounts the rare one at
 * every level, so these counts of that one decision correct it.
 */
import { joinBefore, joinContext, joinFollows, type FittedPairJoinTable, type JoinAfter, type JoinCounts } from "./fitted-pair-join-data.js";

/** A letter with this many splits and at most one join never takes one group for the two sounds. */
const MIN_SPLITS_TO_RULE_OUT = 20;

type Tallies = Map<string, readonly [joined: number, split: number]>;

function add(tallies: Tallies, key: string, [joined, split]: JoinCounts): void {
  const [known, others] = tallies.get(key) ?? [0, 0];
  tallies.set(key, [known + joined, others + split]);
}

/** Witten and Bell's smoothing of the chance to join, over `lower`. */
function smooth(tallies: Tallies, key: string, lower: number): number {
  const [joined, split] = tallies.get(key) ?? [0, 0];
  const outcomes = Number(joined > 0) + Number(split > 0);
  return outcomes ? (joined + outcomes * lower) / (joined + split + outcomes) : lower;
}

/** The chance of one group for two sounds after `letter`, where the chain alone gives `own`. */
export type JoinOdds = (letter: string, after: JoinAfter | undefined, own: number) => number;

/** The odds for each two sounds that one group can spell. */
export function createJoinOdds({ windows }: FittedPairJoinTable): ReadonlyMap<string, JoinOdds> {
  return new Map(Object.entries(windows).map(([sounds, contexts]) => {
    const anywhere: Tallies = new Map();
    const tallies: Tallies = new Map();
    for (const [context, counts] of Object.entries(contexts)) {
      const [letter, follows, sound] = context.split(" ");
      add(anywhere, letter, counts);
      add(tallies, `class ${joinBefore(letter)} ${follows}`, counts);
      add(tallies, `${letter} ${follows}`, counts);
      if (sound !== undefined) add(tallies, context, counts);
    }
    return [sounds, (letter, after, own) => {
      const [joined, split] = anywhere.get(letter) ?? [0, 0];
      if (joined <= 1 && split >= MIN_SPLITS_TO_RULE_OUT) return 0;
      const follows = joinFollows(after);
      const byLetter = smooth(tallies, `${letter} ${follows}`, smooth(tallies, `class ${joinBefore(letter)} ${follows}`, own));
      return after ? smooth(tallies, joinContext(letter, after), byLetter) : byLetter;
    }];
  }));
}
