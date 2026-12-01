/**
 * Fitted E2 engine tables for #555 E3 bake-off engines.
 *
 * Tables are stress-collapsed: selection still runs before assign_stress.
 * Loaded via a static JSON import so the browser / Vite worker bundle never
 * pulls in `node:fs` / `node:path` / `node:url`.
 */
import fittedEngineTablesJson from "./data/e2-engine-tables-v1.json" with { type: "json" };

export const FITTED_ENGINE_TABLES_VERSION = "e2-engine-tables-v1" as const;

export type FittedPos = "mono" | "init" | "medial" | "final";

export interface FittedWeightedOutcome {
  outcome: string;
  weight: number;
}

export interface FittedEngineTables {
  version: typeof FITTED_ENGINE_TABLES_VERSION;
  source: {
    countsDigest: string;
    weighting: string;
    assumption: string;
  };
  onsetByPos: Record<FittedPos, FittedWeightedOutcome[]>;
  nucleusByPos: Record<FittedPos, FittedWeightedOutcome[]>;
  codaByPos: Record<FittedPos, FittedWeightedOutcome[]>;
  rimeByPos: Record<FittedPos, FittedWeightedOutcome[]>;
  onsetByPrev: Record<string, FittedWeightedOutcome[]>;
  nucleusByOnset: Record<string, FittedWeightedOutcome[]>;
  nucleusByOnsetClass: Record<string, FittedWeightedOutcome[]>;
  nucleusByPosMarginal: Record<FittedPos, FittedWeightedOutcome[]>;
  /**
   * Stress-collapsed vowel→next-sound from E2 neighbor.vowelNext.
   * Keys: `${pos}|${vowel}` where pos is medial/final/mono.
   */
  vowelNextByVowel: Record<string, FittedWeightedOutcome[]>;
  /** Natural-class backoff for vowel→next: `${pos}|${class}`. */
  vowelNextByVowelClass: Record<string, FittedWeightedOutcome[]>;
}

const bundledTables = fittedEngineTablesJson as FittedEngineTables;

/** Load (and cache) the shipped E2 engine tables. */
export function loadFittedEngineTables(): FittedEngineTables {
  if (bundledTables.version !== FITTED_ENGINE_TABLES_VERSION) {
    throw new Error(`Unexpected fitted engine tables version: ${bundledTables.version}`);
  }
  return bundledTables;
}

/** Syllable-index position used by the offline bake-off selectors. */
export function fittedPosition(index: number, syllableCount: number): FittedPos {
  if (syllableCount === 1) return "mono";
  if (index === 0) return "init";
  if (index === syllableCount - 1) return "final";
  return "medial";
}

/**
 * E2 onset slots are only `initial`/`medial`; final-syllable onsets live under
 * medial. Rime slots are only `medial`/`final`; non-final rimes live under medial.
 */
export function onsetTablePos(pos: FittedPos): FittedPos {
  if (pos === "final") return "medial";
  return pos;
}

export function rimeTablePos(pos: FittedPos): FittedPos {
  if (pos === "init") return "medial";
  return pos;
}

/** vowelNext uses medial/final (and mono←final); init maps to medial. */
export function vowelNextTablePos(pos: FittedPos): FittedPos {
  if (pos === "init") return "medial";
  if (pos === "mono") return "mono";
  return pos;
}
