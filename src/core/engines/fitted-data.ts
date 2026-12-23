/**
 * Fitted E2 tables used by the English joint-rime-onset and sound-first engines.
 *
 * `v2` preserves stress labels (`P`, `S`, `U`) on rimes and onset→nucleus
 * tables and separates primary-stressed monosyllables (`mono` / `mono:P`).
 * Loaded via a static JSON import so the browser / Vite worker bundle never
 * pulls in `node:fs` / `node:path` / `node:url`.
 */
import fittedEngineTablesJson from "./data/e2-engine-tables-v2.json" with { type: "json" };

export const FITTED_ENGINE_TABLES_VERSION = "e2-engine-tables-v2" as const;

export type FittedPos = "mono" | "init" | "medial" | "final";
export type FittedStressLetter = "P" | "S" | "U";

/** Syllables in a root whose final rimes are counted apart: two, three, or four and more. */
export type RootLengthClass = "2" | "3" | "4+";

/** One-syllable roots have no class: they draw from the `mono` tables. */
export function rootLengthClass(syllables: number): RootLengthClass | undefined {
  if (syllables < 2) return undefined;
  return syllables === 2 ? "2" : syllables === 3 ? "3" : "4+";
}

export interface FittedWeightedOutcome {
  outcome: string;
  weight: number;
}

export interface FittedEngineTables {
  version: typeof FITTED_ENGINE_TABLES_VERSION;
  source: {
    mappedRootsDigest: string;
    policy: string;
    weighting: string;
    roots: number;
    monoExcludedUnstressed: number;
  };
  onsetByPos: Record<FittedPos, FittedWeightedOutcome[]>;
  codaByPos: Record<FittedPos, FittedWeightedOutcome[]>;
  rimeByPos: Record<FittedPos, FittedWeightedOutcome[]>;
  rimeByPosStress: Record<string, FittedWeightedOutcome[]>;
  /**
   * The `final:${stress}` counts of `rimeByPosStress` split by root length, then
   * stress. Without them every length draws from the pooled rows.
   */
  finalRimesByLength?: Readonly<Partial<Record<RootLengthClass,
    Readonly<Partial<Record<FittedStressLetter, Readonly<Record<string, number>>>>>>>>;
  /**
   * Counts of whole endings in roots of three or more syllables, by `endingKey`.
   * An ending is `vowel/coda/onset/vowel/coda` from the last vowel but one, with
   * spaces inside clusters. Without them endings are drawn sound by sound.
   */
  rootEndings?: Readonly<Record<string, Readonly<Record<string, number>>>>;
  /**
   * Counts of two vowels in a row, by first vowel, then second. Without them a
   * syllable that opens with a vowel ignores the vowel before it.
   */
  vowelPairs?: Readonly<Record<string, Readonly<Record<string, number>>>>;
  /**
   * Each onset's syllables by vowel and by `${pos}:${stress}`, with spaces inside
   * onsets. Without them a vowel depends on the onset's last sound alone.
   */
  onsetVowels?: Readonly<Record<string, {
    readonly vowels: Readonly<Record<string, number>>;
    readonly places: Readonly<Record<string, number>>;
  }>>;
  onsetByPrev: Record<string, FittedWeightedOutcome[]>;
  nucleusByOnset: Record<string, FittedWeightedOutcome[]>;
  nucleusByOnsetClass: Record<string, FittedWeightedOutcome[]>;
  nucleusByOnsetStress: Record<string, FittedWeightedOutcome[]>;
  nucleusByOnsetClassStress: Record<string, FittedWeightedOutcome[]>;
}

const bundledTables = fittedEngineTablesJson as FittedEngineTables;

/** Load (and cache) the shipped fitted engine tables. */
export function loadFittedEngineTables(): FittedEngineTables {
  if (bundledTables.version !== FITTED_ENGINE_TABLES_VERSION) {
    throw new Error(`Unexpected fitted engine tables version: ${bundledTables.version}`);
  }
  return bundledTables;
}

/** Every rime the tables hold at any position and stress. */
export function attestedRimes(tables: FittedEngineTables): ReadonlySet<string> {
  return new Set([...Object.values(tables.rimeByPos), ...Object.values(tables.rimeByPosStress)]
    .flatMap(rows => rows.filter(row => row.weight > 0).map(row => row.outcome)));
}

/** Syllable-index position used by the fitted engines. */
export function fittedPosition(index: number, syllableCount: number): FittedPos {
  if (syllableCount === 1) return "mono";
  if (index === 0) return "init";
  if (index === syllableCount - 1) return "final";
  return "medial";
}

/**
 * Fallback position when a split onset position has no rows: final-syllable
 * onsets fall back to medial.
 */
export function onsetTablePos(pos: FittedPos): FittedPos {
  if (pos === "final") return "medial";
  return pos;
}

export function rimeTablePos(pos: FittedPos): FittedPos {
  if (pos === "init") return "medial";
  return pos;
}
