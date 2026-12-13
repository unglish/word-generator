import { ROOT_EDGE, type FittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import type { FittedPairTrigramTable } from "./fitted-pair-trigram-data.js";

/** A single-sound initial spelling that needs evidence for the following sound. */
export interface InitialSpelling {
  readonly letters: string;
  readonly sound: string;
  readonly avoid?: readonly string[];
}

const plain = (sound: string) => sound.replace(/[+-]\$$/, "");

/** Compile the root-edge histories once. Keep end stress for the probability
 * cap, but pool it when checking how two initial letters can be read. */
export function initialSpellingPolicy(
  table: FittedPairBigramTable,
  trigrams: FittedPairTrigramTable,
  rules: readonly InitialSpelling[],
) {
  const starts = new Map<number, { rule: InitialSpelling; next: Set<string> }>();
  for (const rule of rules) {
    const pair = table.pairs.indexOf(`${rule.letters} ${rule.sound}`);
    if (pair > ROOT_EDGE) starts.set(pair, { rule, next: new Set() });
  }
  const readings = new Set<string>();
  for (let i = 0; i < trigrams.histories.length; i += 2) {
    if (trigrams.histories[i] !== ROOT_EDGE) continue;
    const first = trigrams.histories[i + 1];
    const [letters, sound, second] = table.pairs[first].split(" ");
    const followers = trigrams.follows[i / 2];
    for (let j = 0; j < followers.length; j += 2) {
      if (followers[j] === ROOT_EDGE) continue;
      const [more, next] = table.pairs[followers[j]].split(" ");
      starts.get(first)?.next.add(next);
      readings.add(`${(letters + more).slice(0, 2)} ${sound} ${plain(second ?? next)}`);
    }
  }

  function unsupported(pair: number, next: string): boolean {
    const start = starts.get(pair);
    return !!start && !start.next.has(next);
  }

  /** Cap unsupported choices at their root-edge share of the single-sound
   * mass. Redistribute only the excess, leaving the join odds untouched. */
  function limit(
    next: string, singles: readonly number[], weights: Float64Array, mass: number,
    prior: (pair: number) => number,
  ): void {
    const total = singles.reduce((sum, pair) => sum + prior(pair), 0);
    if (!total) return;
    let released = 0;
    let rest = 0;
    for (const [k, pair] of singles.entries()) {
      if (unsupported(pair, next)) released += Math.max(0, weights[k] - mass * prior(pair) / total);
      else rest += weights[k];
    }
    if (!released || !rest) return;
    for (const [k, pair] of singles.entries()) {
      if (unsupported(pair, next)) weights[k] = Math.min(weights[k], mass * prior(pair) / total);
      else weights[k] *= 1 + released / rest;
    }
  }

  function canReplace(pair: number, next: string): boolean {
    const start = starts.get(pair);
    if (!start || start.next.has(next)) return false;
    // Either stress of the same root-final sound supports the original.
    return !next.endsWith("$") || !start.next.has(plain(next) + (next.endsWith("+$") ? "-$" : "+$"));
  }

  function supports(pair: number, next: string, group: string, prefix: string): boolean {
    const rule = starts.get(pair)?.rule;
    return !!rule && !rules.some(r => r.letters === group) && !rule.avoid?.includes(group)
      && readings.has(`${prefix} ${rule.sound} ${plain(next)}`);
  }

  return { canReplace, limit, supports };
}
