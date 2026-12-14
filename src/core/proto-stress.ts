// PROTOTYPE ONLY (scratch copy). Shared state for the stress prototype variants.
import { readFileSync } from "node:fs";

export interface ProtoStressTable {
  alpha: number;
  featureCount: number;
  prior: Record<string, Record<string, number>>;
  emission: Record<string, Record<string, number>>;
  emissionTotals: Record<string, number>;
}

let table: ProtoStressTable | undefined;
export const protoStressTable = (): ProtoStressTable =>
  (table ??= JSON.parse(
    readFileSync(new URL("../../data/proto-stress-table.json", import.meta.url), "utf8"),
  ) as ProtoStressTable);

export const protoVariant = (): string => process.env.PROTO_VARIANT ?? "skip";

export type ProtoLevel = "P" | "S" | "U";
export type ProtoPosition = "initial" | "medial" | "final";
export const protoPosition = (i: number, n: number): ProtoPosition =>
  i === 0 ? "initial" : i === n - 1 ? "final" : "medial";

let planned: string | undefined;
export const setPlannedPattern = (pattern: string | undefined): void => { planned = pattern; };
export const takePlannedPattern = (): string | undefined => {
  const pattern = planned;
  planned = undefined;
  return pattern;
};
export const protoCounters = { planned: 0, plannedApplied: 0, plannedLengthMismatch: 0 };

const LEVELS: readonly ProtoLevel[] = ["P", "S", "U"];
const shapeSuffix = (closed: boolean) => (closed ? "/closed" : "/open");

function closedShare(level: string, position: ProtoPosition, closed: boolean): number {
  const row = protoStressTable().emission[`${level}/${position}`] ?? {};
  let match = 0;
  let all = 0;
  for (const [feature, count] of Object.entries(row)) {
    all += count;
    if (feature.endsWith(shapeSuffix(closed))) match += count;
  }
  return (match + 0.5) / (all + 1);
}

/** P(pattern | syllable count) x product of P(open or closed | level, position), for the planned shape. */
export function drawPlannedPattern(closed: readonly (boolean | undefined)[], rand: () => number): string | undefined {
  const n = closed.length;
  const patterns = Object.entries(protoStressTable().prior[String(n)] ?? {})
    .filter(([pattern]) => pattern.split("P").length === 2);
  if (patterns.length === 0) return undefined;
  const weights = patterns.map(([pattern, count]): [string, number] => {
    let weight = count;
    for (let i = 0; i < n; i++) {
      const shape = closed[i];
      if (shape !== undefined) weight *= closedShare(pattern[i], protoPosition(i, n), shape);
    }
    return [pattern, weight];
  });
  let total = 0;
  for (const [, weight] of weights) total += weight;
  let u = rand() * total;
  for (const [pattern, weight] of weights) {
    u -= weight;
    if (u < 0) return pattern;
  }
  return weights[weights.length - 1][0];
}

const multipliers = new Map<string, number>();
/** P(vowel | level, position, shape) / P(vowel | position, shape): how the planned stress level reweights a vowel. */
export function vowelMultiplier(vowel: string, level: ProtoLevel, position: ProtoPosition, closed?: boolean): number {
  const key = `${vowel}|${level}|${position}|${closed}`;
  const cached = multipliers.get(key);
  if (cached !== undefined) return cached;
  // With the shape unknown (sound-first draws the vowel before its coda), both shapes count.
  const inShape = (f: string) => closed === undefined || f.endsWith(shapeSuffix(closed));
  const isVowel = (f: string) => f.slice(0, f.lastIndexOf("/")) === vowel;
  let num = 0, numAll = 0, den = 0, denAll = 0;
  for (const l of LEVELS) {
    const row = protoStressTable().emission[`${l}/${position}`] ?? {};
    for (const [f, count] of Object.entries(row)) {
      if (!inShape(f)) continue;
      denAll += count;
      if (isVowel(f)) den += count;
      if (l === level) {
        numAll += count;
        if (isVowel(f)) num += count;
      }
    }
  }
  // A vowel the dictionary never has in this position and shape keeps its drawn weight.
  const value = den === 0 || numAll === 0 ? 1 : Math.max((num / numAll) / (den / denAll), 1e-4);
  multipliers.set(key, value);
  return value;
}
