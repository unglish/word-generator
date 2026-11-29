import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import type { PlaceReturnedSecondary, PlaceSecondary } from "../../src/core/experimental-root-stress.js";
import { allowsSecondaryStress } from "../../src/core/stress-repair.js";
import getWeightedOption from "../../src/utils/getWeightedOption.js";
import { targets } from "./config.js";
import { ruleStatus, rules, sameNucleus } from "./reduction-status.js";

interface Cell {
  probability: number;
  weights: [number, number][];
}

const nucleusRules = targets.production.pronunciation.stress.nucleus;

function isCell(value: unknown): value is Cell {
  if (typeof value !== "object" || value === null || !("probability" in value) || !("weights" in value)) return false;
  return typeof value.probability === "number" && value.probability >= 0 && value.probability <= 1
    && Array.isArray(value.weights) && value.weights.every(row =>
      Array.isArray(row) && row.length === 2 && row.every(w => Number.isFinite(w) && w >= 0));
}

async function loadCells(fold: number): Promise<Map<string, Cell> | undefined> {
  const variant = process.env.X2_RHYTHM_VARIANT;
  if (!variant) return undefined;
  assert.equal(variant, "hybrid");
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
  return table;
}

export async function stableStrategy(fold: number) {
  const table = await loadCells(fold);
  if (!table) return;
  const place: PlaceSecondary = ({ syllables, rand }) => {
    const retained = syllables.flatMap((s, i) => s.stress === "ˌ" ? [i] : []);
    if (retained.length || (syllables.length !== 2 && syllables.length !== 3)) return retained;
    const primary = syllables.findIndex(s => s.stress === "ˈ");
    const cell = table.get(`${syllables.length}/${primary}`);
    if (!cell) return retained;
    const candidates: [number, number][] = [];
    for (const [i, syllable] of syllables.entries()) {
      if (i === primary || !allowsSecondaryStress(syllable, nucleusRules)) continue;
      if (syllable.nucleus.some(vowel => rules.has(vowel.sound))) continue;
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

export async function returnedStrategy(fold: number): Promise<PlaceReturnedSecondary | undefined> {
  const table = await loadCells(fold);
  if (!table) return;
  return ({ lexical, surface, rand }) => {
    const { root, rootSyllableStart: start } = lexical;
    if (root.length !== 4 || root.some(s => s.stress === "ˌ")) return;
    const primary = root.findIndex(s => s.stress === "ˈ");
    const cell = table.get(`${root.length}/${primary}`);
    if (!cell) return;
    const candidates: [number, number][] = [];
    for (const [i, base] of root.entries()) {
      if (base.stress || !allowsSecondaryStress(base, nucleusRules)) continue;
      const index = start + i;
      const assembled = lexical.syllables[index];
      const pronounced = surface[index];
      if (assembled.stress || pronounced.stress || !sameNucleus(base, assembled) || !sameNucleus(base, pronounced)) continue;
      const [open, closed] = cell.weights[i];
      const weight = base.coda.length ? closed : open;
      if (weight > 0 && ruleStatus(assembled, index, surface.length - 1, start + root.length - 1) !== "active") {
        candidates.push([i, weight]);
      }
    }
    if (candidates.length && rand() < cell.probability) return getWeightedOption(candidates, rand);
  };
}
