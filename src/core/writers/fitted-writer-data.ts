/**
 * The fitted writer table (#604 W4), built from the aligned audited roots by
 * `npm run fit:writer-tables` (`evaluation/corpus/build-fitted-writer-data.ts`).
 * Loaded with a static JSON import so the browser bundle never pulls in
 * `node:fs`.
 */
import table from "./data/fitted-writer-v1.json" with { type: "json" };

export const FITTED_WRITER_TABLE_VERSION = "fitted-writer-v1" as const;

/** Letter groups and the number of aligned pairs that spell the sounds with each, most frequent first. */
export type LetterCounts = Readonly<Record<string, number>>;

/** How often two adjacent sounds start one pair, against a one-sound pair followed by the second sound. */
export interface SequenceCounts {
  /** The first sound is spelled by a one-sound pair and the second sound follows. */
  readonly split: number;
  /** The letter groups that spell both sounds as one pair (`x` for /k s/, `le` for /ə l/). */
  readonly joint: LetterCounts;
}

/** What a fitted table was fitted from, so a regeneration can be checked against it. */
export interface FittedTableSource {
  readonly alignment: string;
  readonly alignedDigest: string;
  readonly cmu: string;
  readonly phaseOne: string;
  readonly codaAudit: string;
  /** The aligned roots the table was fitted from. */
  readonly roots: number;
  /** The rule that left aligned roots out of the fit, and how many it left out. */
  readonly leftOut: { readonly rule: string; readonly roots: number };
  readonly weighting: string;
}

export interface FittedWriterTable {
  readonly version: typeof FITTED_WRITER_TABLE_VERSION;
  readonly source: FittedTableSource;
  /** Letter groups of one-sound pairs, by sound. */
  readonly sounds: Readonly<Record<string, LetterCounts>>;
  /** Two-sound sequences that some pair spells as one, keyed `a b`. */
  readonly sequences: Readonly<Record<string, SequenceCounts>>;
}

const bundledTable = table as FittedWriterTable;

export function loadFittedWriterTable(): FittedWriterTable {
  if (bundledTable.version !== FITTED_WRITER_TABLE_VERSION) {
    throw new Error(`Unexpected fitted writer table version: ${bundledTable.version}`);
  }
  return bundledTable;
}
