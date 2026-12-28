import { checkEntries, isCounts, isRecord, isWeight } from "../table-checks.js";

/**
 * The sound tables a fitted engine draws from. A config names its own in
 * `fittedRoots`, built by `npm run fit:engine-tables`.
 *
 * `v2` preserves stress labels (`P`, `S`, `U`) on rimes and onset→nucleus
 * tables and separates primary-stressed monosyllables (`mono` / `mono:P`).
 */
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
  /** Onset clusters by syllable position. */
  onsetByPos: Record<FittedPos, FittedWeightedOutcome[]>;
  /** Coda clusters by position. */
  codaByPos: Record<FittedPos, FittedWeightedOutcome[]>;
  /** Nucleus and coda together by position, at any stress. */
  rimeByPos: Record<FittedPos, FittedWeightedOutcome[]>;
  /** Nucleus and coda together by `${pos}:${stress}`. */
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
  /** Onsets by `${pos}|${sound}`, the sound that ends the syllable before. */
  onsetByPrev: Record<string, FittedWeightedOutcome[]>;
  /** Nuclei by `${pos}|${sound}`, the onset's last sound or `#`. */
  nucleusByOnset: Record<string, FittedWeightedOutcome[]>;
  /** The same by that sound's natural class, for sounds with few roots. */
  nucleusByOnsetClass: Record<string, FittedWeightedOutcome[]>;
  /** Nuclei by `${pos}:${stress}|${sound}`. */
  nucleusByOnsetStress: Record<string, FittedWeightedOutcome[]>;
  nucleusByOnsetClassStress: Record<string, FittedWeightedOutcome[]>;
}

const POSITIONS: readonly FittedPos[] = ["mono", "init", "medial", "final"];
/** Callers can ask for roots of any length, so these need rows for every position. */
const PARTS_BY_POSITION = ["onsetByPos", "codaByPos", "rimeByPos"] as const;
const OTHER_PARTS = [
  "rimeByPosStress", "onsetByPrev",
  "nucleusByOnset", "nucleusByOnsetClass", "nucleusByOnsetStress", "nucleusByOnsetClassStress",
] as const satisfies readonly (keyof FittedEngineTables)[];

/** Rows with something to draw. */
const isRows = (value: unknown): boolean => Array.isArray(value)
  && value.every((row) => isRecord(row) && typeof row.outcome === "string" && isWeight(row.weight))
  && value.some(({ weight }) => weight > 0);

/** What one entry of each part must be. */
const ENTRY_CHECKS: Record<Exclude<keyof FittedEngineTables, "version" | "source">, (entry: unknown) => boolean> = {
  onsetByPos: isRows,
  codaByPos: isRows,
  rimeByPos: isRows,
  rimeByPosStress: isRows,
  finalRimesByLength: (byStress) => isRecord(byStress) && Object.values(byStress).every(isCounts),
  rootEndings: isCounts,
  vowelPairs: isCounts,
  onsetVowels: (onset) => isRecord(onset) && isCounts(onset.vowels) && isCounts(onset.places),
  onsetByPrev: isRows,
  nucleusByOnset: isRows,
  nucleusByOnsetClass: isRows,
  nucleusByOnsetStress: isRows,
  nucleusByOnsetClassStress: isRows,
};

/** Check tables supplied by a config. */
export function validateFittedRoots(tables: FittedEngineTables | undefined): void {
  if (tables?.version !== FITTED_ENGINE_TABLES_VERSION) {
    throw new Error(`fittedRoots must be a "${FITTED_ENGINE_TABLES_VERSION}" table of root sounds. English ones are in englishConfig.root.fittedRoots.`);
  }
  const missing = [
    ...PARTS_BY_POSITION.flatMap((part) =>
      POSITIONS.filter((pos) => !tables[part]?.[pos]?.length).map((pos) => `${part}.${pos}`)),
    ...OTHER_PARTS.filter((part) => !Object.keys(tables[part] ?? {}).length),
  ];
  if (missing.length) throw new Error(`fittedRoots has no ${missing.join(", ")}`);
  for (const [part, isValid] of Object.entries(ENTRY_CHECKS)) {
    const entries = tables[part as keyof typeof ENTRY_CHECKS];
    if (entries !== undefined) checkEntries(entries, `fittedRoots.${part}`, isValid);
  }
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
