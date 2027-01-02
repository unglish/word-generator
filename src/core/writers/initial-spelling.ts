/** Holds rare ways to spell a root's first sound, such as the gn of *gnome*, to the share dictionary roots give them. */
import type { InitialSpelling } from "../../config/language.js";
import { ROOT_EDGE } from "./fitted-pair-bigram-data.js";
import type { FittedSpellings } from "./fitted-tables.js";
import type { Pair } from "./pair-chain.js";

/** A root's first sound, as its one-sound spellings compete for it. */
export interface Opening {
  readonly singles: readonly Pair[];
  /** The next sound, keyed with its stress where it ends the root. */
  readonly next: string;
  readonly oneSyllable: boolean;
}

const plain = (key: string) => key.replace(/[+-]\$$/, "");

/** Hold each capped weight to its share of them all, and split the excess among the others. Kept weights take none of it. */
function capShares(weights: number[], singles: readonly Pair[], capOf: (pair: Pair) => number | "keep" | undefined): void {
  const own = weights.slice(0, singles.length);
  const mass = own.reduce((sum, weight) => sum + weight, 0);
  const capped = own.map((weight, i) => {
    const cap = capOf(singles[i]);
    return typeof cap === "number" ? Math.min(weight, mass * cap) : weight;
  });
  const released = mass - capped.reduce((sum, weight) => sum + weight, 0);
  const free = singles.map((pair) => capOf(pair) === undefined);
  const rest = own.reduce((sum, weight, i) => free[i] ? sum + weight : sum, 0);
  if (released > 0 && rest > 0) capped.forEach((weight, i) => { weights[i] = free[i] ? weight * (1 + released / rest) : weight; });
}

export function createInitialSpelling({ bigrams, trigrams }: FittedSpellings, rules: readonly InitialSpelling[]) {
  const ruleOf = ({ letters, key }: Pair) => rules.find((rule) => rule.letters === letters && rule.sound === key);

  /** The sounds that dictionary roots have after each rare spelling, and how their first two letters read. */
  const followers = new Set<string>();
  const readings = new Set<string>();
  trigrams.follows.forEach((next, i) => {
    if (trigrams.histories[2 * i] !== ROOT_EDGE) return;
    const [letters, sound, second] = bigrams.pairs[trigrams.histories[2 * i + 1]].split(" ");
    for (let k = 0; k < next.length; k += 2) {
      if (next[k] === ROOT_EDGE) continue;
      const [more, after] = bigrams.pairs[next[k]].split(" ");
      if (second === undefined) followers.add(`${letters} ${sound} ${after}`);
      readings.add(`${(letters + more).slice(0, 2)} ${sound} ${plain(second ?? after)}`);
    }
  });
  const isSeen = ({ letters, key }: Pair, next: string) => followers.has(`${letters} ${key} ${next}`);

  return {
    /** Cap the spellings that have a set share for roots of this length. */
    capByLength(weights: number[], { singles, oneSyllable }: Opening): void {
      const caps = singles.flatMap((pair) => {
        const rule = ruleOf(pair);
        const share = rule?.mostShare?.[oneSyllable ? "oneSyllable" : "longer"];
        return rule && share !== undefined ? [{ pair, share, avoid: rule.avoid ?? [] }] : [];
      });
      if (!caps.length) return;
      capShares(weights, singles, (pair) => caps.some(({ avoid }) => avoid.includes(pair.letters)) ? "keep"
        : caps.find((cap) => cap.pair === pair)?.share);
    },
    /** Cap the rare spellings that no dictionary root has before this sound at their share of all roots. */
    capUnseen(weights: number[], { singles, next }: Opening, chances: readonly number[]): void {
      const total = singles.reduce((sum, _, i) => sum + chances[i], 0);
      capShares(weights, singles, (pair) => ruleOf(pair) && !isSeen(pair, next) ? chances[singles.indexOf(pair)] / total : undefined);
    },
    /** Whether a root starts with a rare spelling that no dictionary root has before this sound, whatever its stress. */
    isDoubtful: (first: Pair, next: string): boolean => ruleOf(first) !== undefined
      && ![next, `${plain(next)}+$`, `${plain(next)}-$`].some((key, i) => (i === 0 || next.endsWith("$")) && isSeen(first, key)),
    /** Whether other opening letters read as the same sounds. */
    canReplace(first: Pair, next: string, [letters, more = ""]: readonly string[]): boolean {
      return !rules.some((rule) => rule.letters === letters) && !ruleOf(first)?.avoid?.includes(letters)
        && readings.has(`${(letters + more).slice(0, 2)} ${first.key} ${plain(next)}`);
    },
  };
}
