import { describe, expect, it } from "vitest";
import { createGenerator, createSeededRng, englishConfig } from "../../index.js";
import { listRootEngines } from "./registry.js";
import { INDEPENDENT_ENGINE_ID } from "./independent.js";
import { VOWEL_NEIGHBOR_ENGINE_ID } from "./vowel-neighbor.js";
import { JOINT_RIME_ENGINE_ID } from "./joint-rime.js";
import {
  pickNucleusRows,
  SPARSE_CONTEXT_MIN,
} from "./fitted-common.js";
import { loadFittedEngineTables } from "./fitted-data.js";
import "../../test-support/stub-engines.js";

const FITTED_ENGINES = [
  INDEPENDENT_ENGINE_ID,
  VOWEL_NEIGHBOR_ENGINE_ID,
  JOINT_RIME_ENGINE_ID,
] as const;

describe("fitted E3 engines", () => {
  it("registers fitted engines without changing the default", () => {
    const registered = listRootEngines();
    for (const id of FITTED_ENGINES) expect(registered).toContain(id);
    const { generateWord } = createGenerator(englishConfig);
    expect(generateWord({ seed: 555_100, morphology: false, trace: true }).trace?.engine)
      .toBe("legacy-weighted");
  });

  for (const engine of FITTED_ENGINES) {
    it(`runs ${engine} through the public generator API deterministically`, () => {
      const { generateWord } = createGenerator({ ...englishConfig, rootEngine: engine });
      const a = generateWord({ seed: 555_200, morphology: false, trace: true });
      const b = generateWord({ seed: 555_200, morphology: false, trace: true });
      expect(a.trace?.engine).toBe(engine);
      expect(a.written.clean).toBe(b.written.clean);
      expect(a.pronunciation).toBe(b.pronunciation);
      expect(a.syllables.length).toBeGreaterThan(0);
      expect(a.written.clean.length).toBeGreaterThan(0);
    });
  }
});

describe("X4 sparse nucleus|onset backoff helper", () => {
  it("does not lock sparse init|/ʒ/ to raw MLE /ɑ/", () => {
    const tables = loadFittedEngineTables();
    const exact = tables.nucleusByOnset["init|ʒ"];
    const exactTotal = exact!.reduce((sum, row) => sum + row.weight, 0);
    expect(exactTotal).toBeLessThan(SPARSE_CONTEXT_MIN);
    const rows = pickNucleusRows(tables, "init", "ʒ", "onset-conditioned");
    expect(rows.some((row) => row.outcome !== "ɑ")).toBe(true);
  });
});

describe("D3 onset neighbour after adjustBoundary", () => {
  it("emits onsetNeighborRedraw when trimming changes the previous phone", () => {
    const { generateWord } = createGenerator({
      ...englishConfig,
      rootEngine: JOINT_RIME_ENGINE_ID,
    });
    let found:
      | {
          previousPhoneBefore: string;
          previousPhoneAfter: string;
        }
      | undefined;
    for (let seed = 555_000; seed < 560_000 && !found; seed++) {
      const word = generateWord({ seed, morphology: false, trace: true, syllableCount: 2 });
      const hit = word.trace?.structural.find((e) => e.event === "onsetNeighborRedraw");
      if (hit && hit.event === "onsetNeighborRedraw") found = hit;
    }
    expect(found).toBeDefined();
    expect(found!.previousPhoneBefore).not.toBe(found!.previousPhoneAfter);
  });
});

describe("rime survival root alignment (seed 96)", () => {
  it("scores prefixed seed 96 against the root span, not the prefix", () => {
    const { generateWord } = createGenerator(englishConfig);
    const word = generateWord({ seed: 96, morphology: true, trace: true, mode: "lexicon" });
    expect(word.lexical?.rootSyllableStart).toBeGreaterThan(0);
    const generated = word.trace!.stages!.find((s) => s.name === "generateSyllables")!.after;
    const start = word.lexical!.rootSyllableStart;
    const rootFinal = word.syllables.slice(start, start + generated.length);
    let correct = 0;
    for (let i = 0; i < generated.length; i++) {
      const before = `${generated[i].nucleus.join(" ")}|${generated[i].coda.join(" ")}`;
      const after = `${rootFinal[i].nucleus.map((p) => p.sound).join(" ")}|${rootFinal[i].coda.map((p) => p.sound).join(" ")}`;
      if (before === after) correct++;
    }
    expect(correct).toBe(generated.length);
  });
});

describe("D3 onset redraw rime legality", () => {
  it("keeps redrawn onsets compatible with the drawn rime on capture streams", () => {
    const { generateWord } = createGenerator({
      ...englishConfig,
      rootEngine: VOWEL_NEIGHBOR_ENGINE_ID,
    });
    const rand = createSeededRng(69212153);
    expect(() => {
      for (let i = 0; i < 500; i++) {
        generateWord({ mode: "lexicon", morphology: true, rand, trace: true });
      }
    }).not.toThrow();
  });
});
