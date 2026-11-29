import { hasCompleteStressTemplate, type StressTemplate, type StressTemplateInput } from "../../src/core/experimental-root-stress.js";
import type { GenerationMode, SyllableShapePlan } from "../../src/types.js";
import getWeightedOption from "../../src/utils/getWeightedOption.js";

type TemplateCounts = Map<string, Map<StressTemplate, number>>;

function stressCell(mode: GenerationMode, plans: readonly SyllableShapePlan[]): string {
  return `${mode}/${plans.map(plan => plan.codaLength === 0 ? "O" : "C").join("")}`;
}

/** Count every mark, including secondary marks assigned by the rhythmic pass. */
type FittedCells = Map<string, [StressTemplate, number][]>;

function sampleCells(exact: FittedCells, byLength: FittedCells) {
  return ({ mode, plans, rand }: StressTemplateInput): StressTemplate | undefined => {
    const options = exact.get(stressCell(mode, plans)) ?? byLength.get(`${mode}/${plans.length}`);
    if (!options) return undefined;
    return plans.length === 1 ? ["ˈ"] : getWeightedOption(options, rand);
  };
}

export function createEmpiricalStressTemplates() {
  const exact: TemplateCounts = new Map();
  const byLength: TemplateCounts = new Map();
  const templates = new Map<string, StressTemplate>();

  function increment(cells: TemplateCounts, key: string, template: StressTemplate): void {
    let counts = cells.get(key);
    if (!counts) {
      counts = new Map();
      cells.set(key, counts);
    }
    counts.set(template, (counts.get(template) ?? 0) + 1);
  }

  return {
    observe(mode: GenerationMode, plans: readonly SyllableShapePlan[], template: StressTemplate): void {
      if (!hasCompleteStressTemplate(template, plans.length)) {
        throw new Error("Expected a complete first-attempt root stress template.");
      }
      const key = template.map(mark => mark ?? ".").join("");
      const canonical = templates.get(key) ?? [...template];
      templates.set(key, canonical);
      increment(exact, stressCell(mode, plans), canonical);
      increment(byLength, `${mode}/${plans.length}`, canonical);
    },
    distribution() {
      const serialize = (cells: TemplateCounts): [string, [StressTemplate, number][]][] =>
        [...cells].map(([cell, counts]) => [cell, [...counts]]);
      return { exact: serialize(exact), byLength: serialize(byLength) };
    },
  };
}

export function loadSampler(fit: unknown) {
  if (!fit || typeof fit !== "object" || !("exact" in fit) || !("byLength" in fit)) {
    throw new Error("Expected exact and length stress tables.");
  }
  function parseCells(cells: unknown): FittedCells {
    if (!Array.isArray(cells)) throw new Error("Expected a stress table.");
    const parsed: FittedCells = new Map();
    for (const entry of cells) {
      if (!Array.isArray(entry) || typeof entry[0] !== "string" || !Array.isArray(entry[1])) {
        throw new Error("Expected a labeled stress table entry.");
      }
      const options: [StressTemplate, number][] = [];
      for (const option of entry[1]) {
        if (!Array.isArray(option) || !Array.isArray(option[0]) ||
          !Number.isSafeInteger(option[1]) || option[1] <= 0) {
          throw new Error("Expected a positively weighted stress template.");
        }
        const marks = option[0].map(mark => {
          if (mark === null || mark === undefined) return undefined;
          if (mark === "ˈ" || mark === "ˌ") return mark;
          throw new Error("Unknown stress mark.");
        });
        if (!hasCompleteStressTemplate(marks, marks.length)) throw new Error("Incomplete fitted stress template.");
        options.push([marks, option[1]]);
      }
      if (!options.length) throw new Error("Empty fitted stress cell.");
      parsed.set(entry[0], options);
    }
    return parsed;
  }
  return sampleCells(parseCells(fit.exact), parseCells(fit.byLength));
}
