/**
 * Ranks a word's sounds against the words of a reference. Every reference row
 * casts one vote. A word is scored by models trained without its fold, and
 * ranked among the reference words of that fold with the same length. Equal
 * sound sequences share a fold, so no word vouches for itself.
 */
import { createHash } from "node:crypto";

export const SCORER_VERSION = "positional-uci-v1";
export const TRIGRAM_SMOOTHING = 0.1;
/** A pair is rare when at most this many reference words contain it. */
export const RARE_PAIR_MAX_ROWS = 4;
const FOLD_COUNT = 5;

export type Symbols = readonly string[];
export interface Ranked { raw: number; percentile: number | null }
export interface Score { length: number; fold: number; peers: number; unigram: Ranked; bigram: Ranked; trigram: Ranked }
export interface Contribution { position: number; symbols: Symbols; count: number; reaching: number }

export const foldFor = (symbols: Symbols): number =>
  Number(createHash("sha256").update(symbols.join(" ")).digest().readBigUInt64BE() % BigInt(FOLD_COUNT));

type Counts = Map<string, number>;
const add = (counts: Counts, key: string): void => { counts.set(key, (counts.get(key) ?? 0) + 1); };

/** One thing that a model counts in a word, out of the times its context came up. */
interface Event { symbols: Symbols; context: string }
interface Model { eventsOf: (symbols: Symbols) => Event[]; combine: (events: Contribution[]) => number }

/** UCI: the symbols at each absolute position, as a share of the words that reach it. */
const positional = (size: number): Model => ({
  eventsOf: symbols => Array.from({ length: Math.max(0, symbols.length - size + 1) }, (_, position) =>
    ({ symbols: symbols.slice(position, position + size), context: String(position) })),
  combine: events => events.reduce((raw, { count, reaching }) => raw + (reaching ? count / reaching : 0), 1),
});

/** The mean log probability of each symbol, and of the word's end, after the two before it. */
const conditional = (vocabulary: number): Model => ({
  eventsOf(symbols) {
    const padded = ["#", "#", ...symbols, "#"];
    return padded.slice(2).map((_, i) => ({ symbols: padded.slice(i, i + 3), context: padded.slice(i, i + 2).join("\t") }));
  },
  combine: events => events.reduce((total, { count, reaching }) =>
    total + Math.log((count + TRIGRAM_SMOOTHING) / (reaching + TRIGRAM_SMOOTHING * vocabulary)), 0) / events.length,
});

const keyOf = ({ symbols, context }: Event): string => [context, ...symbols].join("\t");

/** `100 × (peers below + peers tied / 2) / all peers` over ascending peer scores. */
export function matchedPercentile(sorted: readonly number[], raw: number): number | null {
  if (!sorted.length) return null;
  const firstWhere = (passes: (score: number) => boolean): number => {
    let low = 0, high = sorted.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (passes(sorted[middle])) high = middle;
      else low = middle + 1;
    }
    return low;
  };
  const below = firstWhere(score => score >= raw);
  return 100 * (below + (firstWhere(score => score > raw) - below) / 2) / sorted.length;
}

function fit({ eventsOf, combine }: Model, rows: readonly Symbols[], folds: readonly number[]) {
  const all = { events: new Map() as Counts, contexts: new Map() as Counts };
  const held = Array.from({ length: FOLD_COUNT }, () => ({ events: new Map() as Counts, contexts: new Map() as Counts }));
  for (const [index, row] of rows.entries()) {
    for (const event of eventsOf(row)) {
      for (const counts of [all, held[folds[index]]]) {
        add(counts.events, keyOf(event));
        add(counts.contexts, event.context);
      }
    }
  }
  /** What the model counted for each event, without the words of `fold` if it is given. */
  const explain = (symbols: Symbols, fold?: number): Contribution[] => {
    const without = fold === undefined ? undefined : held[fold];
    return eventsOf(symbols).map((event, position) => ({
      position, symbols: event.symbols,
      count: (all.events.get(keyOf(event)) ?? 0) - (without?.events.get(keyOf(event)) ?? 0),
      reaching: (all.contexts.get(event.context) ?? 0) - (without?.contexts.get(event.context) ?? 0),
    }));
  };
  const peers = new Map<string, number[]>();
  const peersOf = (length: number, fold: number): number[] => {
    const key = `${fold}/${length}`, group = peers.get(key) ?? [];
    peers.set(key, group);
    return group;
  };
  for (const [index, row] of rows.entries()) peersOf(row.length, folds[index]).push(combine(explain(row, folds[index])));
  for (const group of peers.values()) group.sort((a, b) => a - b);
  return {
    explain, peersOf,
    rank(symbols: Symbols, fold: number): Ranked {
      const raw = combine(explain(symbols, fold));
      return { raw, percentile: matchedPercentile(peersOf(symbols.length, fold), raw) };
    },
  };
}

export type RarePair = { symbols: Symbols; referenceRows: number };
const pairsOf = (symbols: Symbols): string[] => symbols.slice(1).map((symbol, i) => `${symbols[i]}\t${symbol}`);

/** `spellings[i]` spells `rows[i]`. */
export function fitScorer(rows: readonly Symbols[], spellings: readonly string[]) {
  const folds = rows.map(foldFor);
  const vocabulary = new Set(rows.flat()).size + 1; // The word's end can follow any context too.
  const [unigram, bigram, trigram] = [positional(1), positional(2), conditional(vocabulary)].map(model => fit(model, rows, folds));

  const pairRows: Counts = new Map();
  for (const row of rows) for (const pair of new Set(pairsOf(row))) add(pairRows, pair);
  const isRare = (pair: string, ownVote = 0): boolean => (pairRows.get(pair) ?? 0) - ownVote <= RARE_PAIR_MAX_ROWS;
  const pronunciations = new Set(rows.map(row => row.join("\t"))), spelled = new Set(spellings);
  return {
    vocabulary,
    /** How many reference words have a rare pair once their own vote is removed. */
    referenceRarePairs: rows.filter(row => pairsOf(row).some(pair => isRare(pair, 1))).length,
    score(symbols: Symbols): Score {
      const fold = foldFor(symbols);
      return {
        length: symbols.length, fold, peers: unigram.peersOf(symbols.length, fold).length,
        unigram: unigram.rank(symbols, fold), bigram: bigram.rank(symbols, fold), trigram: trigram.rank(symbols, fold),
      };
    },
    /** The counts behind a word's own scores. */
    explain: (symbols: Symbols) =>
      ({ unigram: unigram.explain(symbols, foldFor(symbols)), bigram: bigram.explain(symbols, foldFor(symbols)) }),
    /** The counts in the whole reference, which two words share whatever their folds. */
    referenceBigrams: (symbols: Symbols) => bigram.explain(symbols),
    rarePairs: (symbols: Symbols): RarePair[] => pairsOf(symbols).filter(pair => isRare(pair))
      .map(pair => ({ symbols: pair.split("\t"), referenceRows: pairRows.get(pair) ?? 0 })),
    isPronunciation: (symbols: Symbols): boolean => pronunciations.has(symbols.join("\t")),
    isSpelling: (spelling: string): boolean => spelled.has(spelling.toLowerCase()),
  };
}
export type Scorer = ReturnType<typeof fitScorer>;
