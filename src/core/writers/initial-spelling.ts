import { ROOT_EDGE, type FittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import type { FittedPairTrigramTable } from "./fitted-pair-trigram-data.js";

/** A single-sound initial spelling that needs evidence for the following sound. */
export interface InitialSpelling {
  readonly letters: string;
  readonly sound: string;
  /** Spellings that never stand in for this one. */
  readonly avoid?: readonly string[];
  /** The most this spelling may take of the sound's one-sound spellings, by root length. */
  readonly mostShare?: { readonly oneSyllable?: number; readonly longer?: number };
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

  const cappedSounds = new Set(rules.filter(rule => rule.mostShare).map(rule => rule.sound));
  const caps = { oneSyllable: capsFor("oneSyllable"), longer: capsFor("longer") };
  function capsFor(length: "oneSyllable" | "longer") {
    const shares = new Map<number, number>();
    const kept = new Set<number>();
    for (const [pair, { rule }] of starts) {
      const share = rule.mostShare?.[length];
      if (share === undefined) continue;
      shares.set(pair, share);
      for (const letters of rule.avoid ?? []) kept.add(table.pairs.indexOf(`${letters} ${rule.sound}`));
    }
    return { shares, kept };
  }

  function unsupported(pair: number, next: string): boolean {
    const start = starts.get(pair);
    return !!start && !start.next.has(next);
  }

  /** Hold each capped choice to its share of the single-sound mass. The others
   * split the excess in proportion, which leaves the join odds untouched.
   * `kept` choices take none of it. */
  function capShares(
    singles: readonly number[], weights: Float64Array, mass: number,
    shareOf: (pair: number) => number | undefined, kept: (pair: number) => boolean = () => false,
  ): void {
    let released = 0;
    let rest = 0;
    for (const [k, pair] of singles.entries()) {
      const share = shareOf(pair);
      if (kept(pair)) continue;
      if (share === undefined) rest += weights[k];
      else released += Math.max(0, weights[k] - mass * share);
    }
    if (!released || !rest) return;
    for (const [k, pair] of singles.entries()) {
      if (kept(pair)) continue;
      const share = shareOf(pair);
      if (share === undefined) weights[k] *= 1 + released / rest;
      else weights[k] = Math.min(weights[k], mass * share);
    }
  }

  /** Cap unsupported choices at their share at the root edge. */
  function limit(
    next: string, singles: readonly number[], weights: Float64Array, mass: number,
    prior: (pair: number) => number,
  ): void {
    const total = singles.reduce((sum, pair) => sum + prior(pair), 0);
    if (total) capShares(singles, weights, mass, pair => unsupported(pair, next) ? prior(pair) / total : undefined);
  }

  /** Cap every spelling that has a set share for roots of this length. */
  function limitByLength(oneSyllable: boolean, singles: readonly number[], weights: Float64Array, mass: number): void {
    const { shares, kept } = oneSyllable ? caps.oneSyllable : caps.longer;
    if (!singles.some(pair => shares.has(pair))) return;
    capShares(singles, weights, mass, pair => shares.get(pair), pair => kept.has(pair));
  }

  /** Whether `limitByLength` can change a root that starts with this sound. */
  const hasLengthCap = (sound: string): boolean => cappedSounds.has(sound);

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

  return { canReplace, hasLengthCap, limit, limitByLength, supports };
}
