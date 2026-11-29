import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import type { PlaceSecondary } from "../../src/core/experimental-root-stress.js";
import { allowsSecondaryStress } from "../../src/core/stress-repair.js";
import getWeightedOption from "../../src/utils/getWeightedOption.js";
import { targets } from "./config.js";

const rhythmVariants = ["eligible", "after-alternation"] as const;
interface Cell { probability: number; weights: [number, number][] }

const active = process.env.X2_RHYTHM_VARIANT;
const nucleusRules = targets.production.pronunciation.stress.nucleus!;

export async function rhythmStrategy(fold: number) {
  if (!active) return undefined;
  const variant = rhythmVariants.find(v => v === active);
  assert(variant, "Unknown rhythm variant");
  const path = process.env.X2_RHYTHM_FIT;
  assert(path);
  const tables: Record<string, Record<string, Cell>> = JSON.parse(await readFile(path, "utf8"));
  const table = tables[fold];
  const place: PlaceSecondary = ({ syllables, rand }) => {
    const primary = syllables.findIndex(s => s.stress === "ˈ");
    const retained = syllables.flatMap((s, i) => s.stress === "ˌ" ? [i] : []);
    const cell = table[`${syllables.length}/${primary}`];
    if (!cell) return retained;
    const candidates: [number, number][] = [];
    for (const [i, s] of syllables.entries()) {
      if (i === primary || !allowsSecondaryStress(s, nucleusRules)) continue;
      const [open, closed] = cell.weights[i];
      const weight = s.coda.length ? closed : open;
      if (weight > 0) candidates.push([i, weight]);
    }
    return candidates.length && rand() < cell.probability ? [getWeightedOption(candidates, rand)] : [];
  };
  const phase = variant === "eligible" ? "before-alternation" : "after-alternation";
  return { place, phase } satisfies { place: PlaceSecondary; phase: "before-alternation" | "after-alternation" };
}
