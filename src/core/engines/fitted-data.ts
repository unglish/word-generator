/**
 * Fitted E2 engine tables for #555 E3 bake-off engines.
 *
 * Tables are stress-collapsed: selection still runs before assign_stress.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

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
}

let cached: FittedEngineTables | undefined;

function defaultTablesPath(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  return join(here, "../../../data/fitted/e2-engine-tables-v1.json");
}

/** Load (and cache) the shipped E2 engine tables. */
export function loadFittedEngineTables(path = defaultTablesPath()): FittedEngineTables {
  if (cached && path === defaultTablesPath()) return cached;
  const tables = JSON.parse(readFileSync(path, "utf8")) as FittedEngineTables;
  if (tables.version !== FITTED_ENGINE_TABLES_VERSION) {
    throw new Error(`Unexpected fitted engine tables version: ${tables.version}`);
  }
  if (path === defaultTablesPath()) cached = tables;
  return tables;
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
