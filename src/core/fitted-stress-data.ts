/**
 * The fitted root stress table, built from the aligned audited
 * roots by `npm run fit:stress-table`
 * (`evaluation/corpus/build-fitted-stress-data.ts`). It holds raw counts only;
 * `fitted-stress.ts` derives shares and the estimate from them. Loaded with a
 * static JSON import so the browser bundle never pulls in `node:fs`.
 */
import table from "./data/fitted-stress-v1.json" with { type: "json" };

export const FITTED_STRESS_TABLE_VERSION = "fitted-stress-v1" as const;

/** Stress levels in table order. A pattern writes one letter per syllable: `P`, `S` or `U`. */
export const STRESS_LEVELS = ["primary", "secondary", "unstressed"] as const;
export const STRESS_LEVEL_LETTERS = "PSU";

/** Where a syllable sits in a root of two or more syllables. */
export type StressPosition = "initial" | "medial" | "final";

export type StressLevelCounts = readonly [primary: number, secondary: number, unstressed: number];
export type CodaLengthCounts = readonly [open: number, single: number, cluster: number];

/** Index the same three coda shapes when fitting the corpus and drawing an onset. */
export function codaLengthIndex(length: number): 0 | 1 | 2 {
  return length === 0 ? 0 : length === 1 ? 1 : 2;
}

/** How a syllable ends: with a coda, before the next syllable's onset, or straight before its vowel. */
export type SyllableClosure = "open" | "closed" | "beforeVowel";

/** `nextOnsetLength` is undefined for a root's last syllable. */
export function closureOf(codaLength: number, nextOnsetLength: number | undefined): SyllableClosure {
  return codaLength > 0 ? "closed" : nextOnsetLength === 0 ? "beforeVowel" : "open";
}

/** Level counts of one nucleus in one position, by how its syllable ends. */
export interface NucleusStressCounts {
  readonly open?: StressLevelCounts;
  readonly closed?: StressLevelCounts;
  /** Without any in a position, a syllable there that ends before a vowel counts as `open`. */
  readonly beforeVowel?: StressLevelCounts;
}

/** The counts fitted stress is drawn from. A config names its own. */
export interface FittedStressTable {
  /**
   * By syllable count, then pattern: the fitted roots that have it. The draw
   * orders patterns itself, so key order changes no word.
   */
  readonly patterns: Readonly<Record<string, Readonly<Record<string, number>>>>;
  /** By position, then nucleus, its sounds joined by one space. */
  readonly nuclei: Readonly<Record<StressPosition, Readonly<Record<string, NucleusStressCounts>>>>;
  /** Stress counts for final syllables with exactly one onset phone, keyed by that phone. */
  readonly finalSingleOnsets?: Readonly<Record<string, StressLevelCounts>>;
  /** Unstressed final single onsets by preceding phone, then onset phone, split by coda length. */
  readonly finalOnsetsByContext?: Readonly<Record<string, Readonly<Record<string, CodaLengthCounts>>>>;
  /** Unstressed root-final CəC counts, keyed by the single onset and then the single coda. */
  readonly finalSchwaCodas?: Readonly<Record<string, Readonly<Record<string, number>>>>;
}

/** A rule that kept aligned roots out of the fit, and how many it kept out. */
export interface FittedStressLeftOut {
  readonly rule: string;
  readonly roots: number;
}

/** What the table was fitted from: the writer tables' input pins, then each rule that left roots out. */
export interface FittedStressSource {
  readonly alignment: string;
  readonly alignedDigest: string;
  readonly cmu: string;
  readonly phaseOne: string;
  readonly codaAudit: string;
  /** The aligned roots the table was fitted from. */
  readonly roots: number;
  /** Applied in this order; each count is of the roots the earlier rules kept. */
  readonly leftOut: readonly FittedStressLeftOut[];
  readonly weighting: string;
}

/** The table as `npm run fit:stress-table` writes it: the counts, their version and their source. */
export interface FittedStressTableFile extends FittedStressTable {
  readonly version: typeof FITTED_STRESS_TABLE_VERSION;
  readonly source: FittedStressSource;
}

const bundledTable = table as unknown as FittedStressTableFile;

export function loadFittedStressTable(): FittedStressTableFile {
  if (bundledTable.version !== FITTED_STRESS_TABLE_VERSION) {
    throw new Error(`Unexpected fitted stress table version: ${bundledTable.version}`);
  }
  return bundledTable;
}
