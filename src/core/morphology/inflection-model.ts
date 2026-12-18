import type { Syllable } from "../../types.js";

/** [target observations, alternative observations] by root context. */
export type InflectionCounts = Readonly<Record<string, readonly number[]>>;

function stressLevel(length: number, stress: Syllable["stress"], separateStress: boolean) {
  if (length === 1) return "M";
  if (!stress) return "U";
  return separateStress && stress === "ˈ" ? "P" : "S";
}

/** The fitter and the sampler must agree on segment boundaries and stress. */
export function inflectionContexts(length: number, stress: Syllable["stress"], onset: readonly string[],
  nucleus: readonly string[], coda: readonly string[], separateStress: boolean): string[] {
  const size = Math.min(5, length);
  const level = stressLevel(length, stress, separateStress);
  const rime = [...nucleus, ...coda];
  return [
    `length ${size}`, `stress ${size} ${level}`, `final ${level} ${rime.at(-1)}`,
    `rime ${level} ${rime.join(" ")}`, `syllable ${level} ${[...onset, ...rime].join(" ")}`,
  ];
}

export const INFLECTION_PRIOR_COUNT = 32;

/** Smooth from broad to specific, skipping contexts without observations. */
export function smoothedTargetProbability(counts: InflectionCounts, prior: number, contexts: readonly string[]): number {
  let p = prior;
  for (const key of contexts) {
    const row = counts[key];
    if (row) p = (row[0] + INFLECTION_PRIOR_COUNT * p) / (row[0] + row[1] + INFLECTION_PRIOR_COUNT);
  }
  return p;
}
