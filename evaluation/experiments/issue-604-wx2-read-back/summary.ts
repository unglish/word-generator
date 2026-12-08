import type { Scores } from "./reader.js";
import { FLAG_LABELS, FLAGS, type FlagName } from "./thresholds.js";

export interface Row {
  spelling: string;
  bucket: string;
  intended: string[];
  best: string[];
  scores: Scores;
  /** Units the inventory checker could not certify; 0 passes. */
  inventoryBad: number;
  /** The writer's spelling, when it is not `spelling`. */
  written?: string;
  replicate?: number;
}

export const WEAKEST_GRID = [0.001, 0.003, 0.01, 0.02, 0.05] as const;
export const POSTERIOR_GRID = [0.0001, 0.001, 0.01, 0.03] as const;

interface Column { label: string; rate: (rows: readonly Row[]) => number; digits?: number }

const share = (test: (row: Row) => boolean) => (rows: readonly Row[]) => rows.length ? rows.filter(test).length / rows.length : NaN;

const FLAG_ORDER: FlagName[] = ["readBack", "consonant", "vowel", "weakestAll", "posterior", "ser", "notExact"];

/** The main table: the recommended flag, its parts, the compared forms and the inventory checker. */
export const MAIN_COLUMNS: Column[] = [
  ...FLAG_ORDER.map(name => ({ label: FLAG_LABELS[name], rate: share(row => FLAGS[name](row.scores)) })),
  { label: "mean SER", rate: (rows: readonly Row[]) => rows.reduce((s, r) => s + r.scores.ser, 0) / rows.length, digits: 3 },
  { label: "inventory: any unit not certified", rate: share(row => row.inventoryBad > 0) },
];

/** Threshold sensitivity for the graded forms. */
export const GRID_COLUMNS: Column[] = [
  ...WEAKEST_GRID.map(t => ({ label: `consonant < ${t}`, rate: share(row => row.scores.weakestConsonant < t) })),
  ...WEAKEST_GRID.map(t => ({ label: `vowel < ${t}`, rate: share(row => row.scores.weakestVowel < t) })),
  ...WEAKEST_GRID.map(t => ({ label: `any unit < ${t}`, rate: share(row => row.scores.weakest < t) })),
  ...POSTERIOR_GRID.map(t => ({ label: `posterior < ${t}`, rate: share(row => row.scores.posterior < t) })),
];

const format = (value: number, digits?: number) => Number.isNaN(value) ? "—" : digits ? value.toFixed(digits) : `${(100 * value).toFixed(1)}%`;

/**
 * One row per syllable bucket and one for all roots. With several
 * replicates, each cell is the median replicate with the range.
 */
export function table(replicates: readonly (readonly Row[])[], buckets: readonly string[], columns: readonly Column[]): string {
  const header = ["Syllables", "Roots", ...columns.map(c => c.label)];
  const lines = [`| ${header.join(" | ")} |`, `| --- | ${header.slice(1).map(() => "---:").join(" | ")} |`];
  for (const bucket of [...buckets, "all"]) {
    const cells = replicates.map(rows => bucket === "all" ? rows : rows.filter(row => row.bucket === bucket));
    const counts = cells.map(c => c.length);
    const values = columns.map(column => {
      const rates = cells.map(c => column.rate(c)).sort((a, b) => a - b);
      const median = format(rates[(rates.length - 1) >> 1], column.digits);
      return rates.length > 1 ? `${median} (${format(rates[0], column.digits)}–${format(rates[rates.length - 1], column.digits)})` : median;
    });
    lines.push(`| ${bucket} | ${Math.min(...counts)}${Math.max(...counts) !== Math.min(...counts) ? `–${Math.max(...counts)}` : ""} | ${values.join(" | ")} |`);
  }
  return lines.join("\n");
}

/** The units behind a flag, most frequent first, with examples. */
export function flaggedUnits(rows: readonly Row[], flag: "consonant" | "vowel", limit: number): string {
  const units = new Map<string, string[]>();
  for (const row of rows) {
    if (!FLAGS[flag](row.scores)) continue;
    const unit = flag === "consonant" ? row.scores.weakestConsonantUnit : row.scores.weakestVowelUnit;
    if (!units.has(unit)) units.set(unit, []);
    units.get(unit)!.push(row.written ? `\`${row.written}\` (${row.spelling})` : `\`${row.spelling}\``);
  }
  return [...units].sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1)).slice(0, limit)
    .map(([unit, words]) => `- \`${unit}\` ${words.length}: ${words.slice(0, 6).join(", ")}`).join("\n");
}
