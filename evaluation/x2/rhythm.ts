import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import type { PlaceSecondary } from "../../src/core/experimental-root-stress.js";
import { allowsSecondaryStress } from "../../src/core/stress-repair.js";
import getWeightedOption from "../../src/utils/getWeightedOption.js";
import { targets } from "./config.js";

interface Cell {
  probability: number;
  weights: [number, number][];
}

const nucleusRules = targets.production.pronunciation.stress.nucleus;
const reduction = targets.production.pronunciation.vowelReduction;
const sources = new Set(reduction?.rules.map(rule => rule.source));

function isCell(value: unknown): value is Cell {
  if (typeof value !== "object" || value === null || !("probability" in value) || !("weights" in value)) return false;
  return typeof value.probability === "number" && value.probability >= 0 && value.probability <= 1
    && Array.isArray(value.weights) && value.weights.every(row =>
      Array.isArray(row) && row.length === 2 && row.every(w => Number.isFinite(w) && w >= 0));
}

export async function rhythmStrategy(fold: number) {
  const variant = process.env.X2_RHYTHM_VARIANT;
  if (!variant) return undefined;
  assert.equal(variant, "stable-topup");
  const path = process.env.X2_RHYTHM_FIT;
  assert(path);
  const tables: unknown = JSON.parse(await readFile(path, "utf8"));
  assert(tables && typeof tables === "object");
  const data: unknown = Object.getOwnPropertyDescriptor(tables, String(fold))?.value;
  assert(data && typeof data === "object");
  const table = new Map<string, Cell>();
  for (const [address, cell] of Object.entries(data)) {
    assert(isCell(cell) && cell.weights.length === Number(address.split("/")[0]), address);
    table.set(address, cell);
  }
  const place: PlaceSecondary = ({ syllables, rand }) => {
    const primary = syllables.findIndex(s => s.stress === "ˈ");
    const retained = syllables.flatMap((s, i) => s.stress === "ˌ" ? [i] : []);
    if (retained.length) return retained;
    const cell = table.get(`${syllables.length}/${primary}`);
    if (!cell) return retained;
    const candidates: [number, number][] = [];
    for (const [i, syllable] of syllables.entries()) {
      if (i === primary || !allowsSecondaryStress(syllable, nucleusRules)) continue;
      if (syllable.nucleus.some(vowel => sources.has(vowel.sound))) continue;
      const [open, closed] = cell.weights[i];
      const weight = syllable.coda.length ? closed : open;
      if (weight > 0) candidates.push([i, weight]);
    }
    return candidates.length && rand() < cell.probability ? [getWeightedOption(candidates, rand)] : retained;
  };
  return { place, phase: "after-alternation" } satisfies {
    place: PlaceSecondary;
    phase: "after-alternation";
  };
}
