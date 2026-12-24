/**
 * The pair bigram table (#604 W4), built from the aligned audited roots by
 * `npm run fit:writer-tables` (`evaluation/corpus/build-fitted-writer-data.ts`).
 * Loaded with a static JSON import so the browser bundle never pulls in
 * `node:fs`.
 */
import table from "./data/fitted-pair-bigram-v2.json" with { type: "json" };

export const FITTED_PAIR_BIGRAM_TABLE_VERSION = "fitted-pair-bigram-v2" as const;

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
  /** The rule that corrected aligned roots before the fit, and how many it corrected. */
  readonly corrected: { readonly rule: string; readonly roots: number };
  readonly weighting: string;
}

/** The root edge's index in `pairs`. */
export const ROOT_EDGE = 0;

/**
 * A root's last sound as the pairs key it: the sound, `+` when its syllable
 * has primary or secondary stress or `-` when it has none, then `$`
 * (`k+$`, `ə-$`). Every other sound is keyed as itself.
 */
export const rootEndSound = (sound: string, stressed: boolean): string => `${sound}${stressed ? "+" : "-"}$`;

/**
 * The keys a root's last sound is looked up under, first found wins: its own
 * end key, the end key of the other stress, then the plain sound.
 */
export const rootEndLookups = (sound: string, stressed: boolean): readonly string[] =>
  [rootEndSound(sound, stressed), rootEndSound(sound, !stressed), sound];

export interface FittedPairBigramTable {
  readonly version: typeof FITTED_PAIR_BIGRAM_TABLE_VERSION;
  readonly source: FittedTableSource;
  /**
   * Each aligned pair as its letters and the one or two sounds they spell,
   * joined by spaces (`x k s`). The last sound of a root's last pair carries
   * its end key (`ck k+$`, `x k s+$`; see `rootEndSound`). Entry `ROOT_EDGE`
   * is the empty string and marks the root's start and end. The rest are
   * most frequent first.
   */
  readonly pairs: readonly string[];
  /**
   * For each entry of `pairs`, the pairs that follow it in an aligned root
   * and how often, flat as `[pair, count, pair, count, …]` in pair order.
   * What follows `ROOT_EDGE` starts a root; a root ends where `ROOT_EDGE`
   * follows.
   */
  readonly follows: readonly (readonly number[])[];
}

const bundledTable = table as FittedPairBigramTable;

export function loadFittedPairBigramTable(): FittedPairBigramTable {
  if (bundledTable.version !== FITTED_PAIR_BIGRAM_TABLE_VERSION) {
    throw new Error(`Unexpected pair bigram table version: ${bundledTable.version}`);
  }
  return bundledTable;
}
