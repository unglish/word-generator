import { describe, expect, it } from "vitest";
import { createGenerator, createSeededRng, englishConfig } from "../../index.js";
import { listRootEngines } from "./registry.js";
import { INDEPENDENT_ENGINE_ID } from "./independent.js";
import { VOWEL_NEIGHBOR_ENGINE_ID } from "./vowel-neighbor.js";
import { JOINT_RIME_ENGINE_ID } from "./joint-rime.js";
import { JOINT_RIME_ONSET_ENGINE_ID } from "./joint-rime-onset.js";
import {
  classBackoffProbability,
  FITTED_CLASS_BACKOFF_ALPHA,
  materializeClassBackoffWeights,
  naturalClass,
  pickNucleusRows,
  SPARSE_CONTEXT_MIN,
} from "./fitted-common.js";
import {
  loadFittedEngineTables,
  rimeTablePos,
  type FittedWeightedOutcome,
} from "./fitted-data.js";
import "../../test-support/stub-engines.js";

const FITTED_ENGINES = [
  INDEPENDENT_ENGINE_ID,
  VOWEL_NEIGHBOR_ENGINE_ID,
  JOINT_RIME_ENGINE_ID,
  JOINT_RIME_ONSET_ENGINE_ID,
].filter((id) => listRootEngines().includes(id));

function normalize(rows: readonly FittedWeightedOutcome[]): Map<string, number> {
  const total = rows.reduce((sum, row) => sum + row.weight, 0);
  const map = new Map<string, number>();
  if (!(total > 0)) return map;
  for (const row of rows) map.set(row.outcome, row.weight / total);
  return map;
}

function totalVariation(left: Map<string, number>, right: Map<string, number>): number {
  const keys = new Set([...left.keys(), ...right.keys()]);
  let tv = 0;
  for (const key of keys) tv += Math.abs((left.get(key) ?? 0) - (right.get(key) ?? 0));
  return tv / 2;
}

function offlineClassBackoff(
  exact: readonly FittedWeightedOutcome[] | undefined,
  classRows: readonly FittedWeightedOutcome[] | undefined,
  positionRows: readonly FittedWeightedOutcome[] | undefined,
  alpha = FITTED_CLASS_BACKOFF_ALPHA,
): Map<string, number> {
  return normalize(materializeClassBackoffWeights(exact, classRows, positionRows, alpha));
}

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

describe("X4 sparse nucleus|onset backoff", () => {
  it("matches offline class-backoff for sparse init|/ʒ/ (not raw MLE, not pure class)", () => {
    const tables = loadFittedEngineTables();
    const exact = tables.nucleusByOnset["init|ʒ"];
    expect(exact?.length).toBeGreaterThan(0);
    const exactTotal = exact!.reduce((sum, row) => sum + row.weight, 0);
    expect(exactTotal).toBeLessThan(SPARSE_CONTEXT_MIN);
    expect(exact!.every((row) => row.outcome === "ɑ")).toBe(true);

    const slot = rimeTablePos("init");
    const classRows = tables.nucleusByOnsetClass[`init|${naturalClass("ʒ")}`];
    const position = tables.nucleusByPosMarginal[slot] ?? tables.nucleusByPos[slot];
    const offline = offlineClassBackoff(exact, classRows, position);
    const runtime = normalize(pickNucleusRows(tables, "init", "ʒ", "onset-conditioned"));
    expect(totalVariation(runtime, offline)).toBeLessThan(1e-12);

    const pExactAlpha = classBackoffProbability(exact, classRows, position, "ɑ");
    const classOnly = normalize(classRows ?? []);
    const pClass = classOnly.get("ɑ") ?? 0;
    expect(pExactAlpha).toBeGreaterThan(pClass);
    expect(pExactAlpha).toBeLessThan(1);
    expect(runtime.get("ɑ")).toBeCloseTo(pExactAlpha, 12);
    expect([...runtime.keys()].some((outcome) => outcome !== "ɑ")).toBe(true);
  });

  it("matches offline class-backoff for an unseen onset context", () => {
    const tables = loadFittedEngineTables();
    expect(tables.nucleusByOnset["init|zzz"]).toBeUndefined();
    const slot = rimeTablePos("init");
    const classRows = tables.nucleusByOnsetClass[`init|${naturalClass("zzz")}`];
    const position = tables.nucleusByPosMarginal[slot] ?? tables.nucleusByPos[slot];
    const offline = offlineClassBackoff(undefined, classRows, position);
    const runtime = normalize(pickNucleusRows(tables, "init", "zzz", "onset-conditioned"));
    expect(runtime.size).toBeGreaterThan(0);
    expect(totalVariation(runtime, offline)).toBeLessThan(1e-12);
    for (const p of runtime.values()) expect(Number.isFinite(p)).toBe(true);
  });

  it("matches offline class-backoff for well-observed init|/s/ ≈ MLE", () => {
    const tables = loadFittedEngineTables();
    const exact = tables.nucleusByOnset["init|s"];
    expect(exact?.length).toBeGreaterThan(0);
    const exactTotal = exact!.reduce((sum, row) => sum + row.weight, 0);
    expect(exactTotal).toBeGreaterThan(SPARSE_CONTEXT_MIN * 20);

    const slot = rimeTablePos("init");
    const classRows = tables.nucleusByOnsetClass[`init|${naturalClass("s")}`];
    const position = tables.nucleusByPosMarginal[slot] ?? tables.nucleusByPos[slot];
    const offline = offlineClassBackoff(exact, classRows, position);
    const runtime = normalize(pickNucleusRows(tables, "init", "s", "onset-conditioned"));
    const raw = normalize(exact!);
    expect(totalVariation(runtime, offline)).toBeLessThan(1e-12);
    expect(totalVariation(offline, raw)).toBeLessThan(0.05);
  });
});

describe("vowel-neighbor reservation carry", () => {
  it("carries an open-syllable vowel neighbor into the next nucleus when the plan has empty onset", () => {
    const { generateWord } = createGenerator({
      ...englishConfig,
      rootEngine: VOWEL_NEIGHBOR_ENGINE_ID,
      hiatusPolicy: {
        ...englishConfig.hiatusPolicy!,
        planGuardProbability: 0,
      },
      generationWeights: {
        ...englishConfig.generationWeights,
        onsetLength: {
          ...englishConfig.generationWeights.onsetLength,
          followingNucleus: [[0, 100]],
          default: [[0, 100]],
        },
      },
    });

    let applied:
      | { syllableIndex: number; sound: string; reason: string; kind: string }
      | undefined;
    for (let seed = 1; seed < 5_000 && !applied; seed++) {
      const word = generateWord({
        seed,
        morphology: false,
        trace: true,
        syllableCount: 2,
      });
      const hit = word.trace?.structural.find(
        (e) =>
          e.event === "vowelNeighborReservation" &&
          e.kind === "nucleus" &&
          e.reason === "applied",
      );
      if (hit && hit.event === "vowelNeighborReservation") {
        applied = hit;
        const drawn = word.trace?.stages?.find((s) => s.name === "engineDraws")?.after;
        const atDraw = drawn?.[hit.syllableIndex];
        expect(atDraw?.onset ?? null).toEqual([]);
        expect(atDraw?.nucleus ?? null).toEqual([hit.sound]);
      }
    }
    expect(applied).toBeDefined();
  });

  it("traces dropped-shape-onset for seed 5 under default English plans", () => {
    const { generateWord } = createGenerator({
      ...englishConfig,
      rootEngine: VOWEL_NEIGHBOR_ENGINE_ID,
    });
    const word = generateWord({
      seed: 5,
      morphology: false,
      trace: true,
      syllableCount: 2,
    });
    expect(word.written.clean).toBe("fivorn");
    const drop = word.trace?.structural.find(
      (e) =>
        e.event === "vowelNeighborReservation" &&
        e.kind === "nucleus" &&
        e.reason === "dropped-shape-onset",
    );
    expect(drop).toBeDefined();
    expect(drop && drop.event === "vowelNeighborReservation" ? drop.sound : undefined).toBe("ə");
  });
});

describe("D3 onset neighbour after adjustBoundary", () => {
  it("emits onsetNeighborRedraw when trimming changes the previous phone", () => {
    if (!listRootEngines().includes(JOINT_RIME_ENGINE_ID)) return;
    const { generateWord } = createGenerator({
      ...englishConfig,
      rootEngine: JOINT_RIME_ENGINE_ID,
    });
    let found: {
      previousPhoneBefore: string;
      previousPhoneAfter: string;
      onsetBefore: string[];
      onsetAfter: string[];
    } | undefined;
    for (let seed = 555_000; seed < 560_000 && !found; seed++) {
      const word = generateWord({ seed, morphology: false, trace: true, syllableCount: 2 });
      const hit = word.trace?.structural.find((e) => e.event === "onsetNeighborRedraw");
      if (hit && hit.event === "onsetNeighborRedraw") found = hit;
    }
    expect(found).toBeDefined();
    expect(found!.previousPhoneBefore).not.toBe(found!.previousPhoneAfter);
    expect(found!.onsetBefore).toBeDefined();
    expect(found!.onsetAfter).toBeDefined();
  });
});

describe("rime survival root alignment (seed 96)", () => {
  it("scores prefixed seed 96 against the root span, not the prefix", () => {
    const { generateWord } = createGenerator(englishConfig);
    const word = generateWord({ seed: 96, morphology: true, trace: true, mode: "lexicon" });
    expect(word.written.clean.startsWith("pre")).toBe(true);
    expect(word.trace?.morphology?.prefix).toBe("pre");
    expect(word.lexical?.rootSyllableStart).toBeGreaterThan(0);

    const generated = word.trace!.stages!.find((s) => s.name === "generateSyllables")!.after;
    const start = word.lexical!.rootSyllableStart;
    const rootFinal = word.syllables.slice(start, start + generated.length);
    expect(rootFinal.length).toBe(generated.length);

    let naive = 0;
    let correct = 0;
    for (let i = 0; i < generated.length; i++) {
      const before = `${generated[i].nucleus.join(" ")}|${generated[i].coda.join(" ")}`;
      const naiveAfter = `${word.syllables[i].nucleus.map((p) => p.sound).join(" ")}|${word.syllables[i].coda.map((p) => p.sound).join(" ")}`;
      const correctAfter = `${rootFinal[i].nucleus.map((p) => p.sound).join(" ")}|${rootFinal[i].coda.map((p) => p.sound).join(" ")}`;
      if (before === naiveAfter) naive++;
      if (before === correctAfter) correct++;
    }
    expect(naive).toBe(0);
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
