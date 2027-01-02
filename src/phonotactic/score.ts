/** Scores dictionary symbols by how often each follows the one before it in the CMU dictionary. */
import { ALL_ARPABET_PHONEMES, ARPABET_BIGRAM_COUNTS, ARPABET_TOTAL_COUNTS } from "./arpabet-bigrams.js";

export interface ScoredWord {
  readonly arpabet: string;
  /** The word's log2 probability. */
  readonly score: number;
  readonly perBigram: number;
}

export interface ScoreStats {
  readonly mean: number;
  readonly min: number;
  readonly median: number;
}

function summarize(scores: readonly number[]): ScoreStats {
  const sorted = scores.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return { mean: 0, min: 0, median: 0 };
  return { mean: sorted.reduce((sum, score) => sum + score, 0) / sorted.length, min: sorted[0], median: sorted[Math.floor(sorted.length / 2)] };
}

/** Counts one more of every pair, so that none is impossible. */
const logChance = (first: string, second: string): number =>
  Math.log2(((ARPABET_BIGRAM_COUNTS[first]?.[second] ?? 0) + 1) / ((ARPABET_TOTAL_COUNTS[first] ?? 0) + ALL_ARPABET_PHONEMES.size));

export function scoreArpabetWords(arpabetWords: readonly string[]): { words: ScoredWord[]; total: ScoreStats; perBigram: ScoreStats } {
  const words = arpabetWords.map((arpabet): ScoredWord => {
    const symbols = arpabet.trim().split(/\s+/).filter(Boolean);
    if (!symbols.length) return { arpabet, score: -Infinity, perBigram: -Infinity };
    const score = [...symbols, "#"].reduce((sum, symbol, i) => sum + logChance(symbols[i - 1] ?? "#", symbol), 0);
    return { arpabet, score, perBigram: score / (symbols.length + 1) };
  });
  return { words, total: summarize(words.map(({ score }) => score)), perBigram: summarize(words.map(({ perBigram }) => perBigram)) };
}
