import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { E2_FITTING_ASSUMPTION } from "../corpus/fit-assumption.js";
import {
  ALPHA_GRID,
  compareEstimationMethods,
  estimateRaw,
  scoreHeldOut,
} from "../corpus/fit-estimate.js";
import {
  assertSyllableSlotParity,
  countNeighborEvents,
  countPronunciationLeaks,
  fitIdentity,
  fitRawTables,
  naturalClass,
  parseMappedRootsJsonl,
  splitMappedRoots,
  stressedPronunciationKey,
  subsampleMappedRoots,
  type MappedRootRow,
} from "../corpus/fit-tables.js";
import { histogram } from "../corpus/joint.js";
import { mapCmuTokens } from "../corpus/variety-adapter.js";
import type { Syllabification } from "../corpus/syllabified-reference.js";

/** Test syllabification: longest open medial onset (single consonants go to the following onset). */
function openMedialSplits(phones: ReturnType<typeof mapCmuTokens>): Syllabification {
  const nuclei = phones.flatMap((phone, index) => phone.kind === "vowel" ? [index] : []);
  if (!nuclei.length) throw new Error("Test root needs a vowel.");
  const syllables = nuclei.map((vowel, index) => {
    const start = index === 0 ? 0 : nuclei[index - 1] + 1;
    const end = index === nuclei.length - 1 ? phones.length : nuclei[index + 1];
    return {
      onset: Array.from({ length: vowel - start }, (_, offset) => start + offset),
      nucleus: [vowel],
      coda: Array.from({ length: end - vowel - 1 }, (_, offset) => vowel + 1 + offset),
    };
  });
  // Move each medial coda into the next onset (open left syllable).
  for (let index = 0; index + 1 < syllables.length; index++) {
    syllables[index + 1].onset = [...syllables[index].coda, ...syllables[index + 1].onset];
    syllables[index].coda = [];
  }
  return { status: "inferred", policy: "audited-min3", boundaries: [], syllables };
}

function root(tokens: string[], spelling: string, surfaces = 1, splits?: MappedRootRow["splits"]): MappedRootRow {
  const phones = mapCmuTokens(tokens);
  return {
    source: { line: 1, label: "", spelling },
    surfaces: Array.from({ length: surfaces }, (_, i) => ({
      line: i + 1,
      spelling: i ? `${spelling}${i}` : spelling,
      stem: spelling,
    })),
    phones,
    splits: splits ?? { "audited-min3": openMedialSplits(phones) },
  };
}

describe("E2 fit identities", () => {
  it("maps ER to ɚ while keeping the AH convention", () => {
    const phones = mapCmuTokens(["AH0", "ER1", "AH1", "T"]);
    expect(phones.map(fitIdentity)).toEqual(["ə", "ɚ", "ʌ", "t"]);
    expect(naturalClass("ɚ")).toBe("vowel:rhotic");
    expect(naturalClass("ɪ")).toBe("vowel:checked");
    expect(naturalClass("t")).toBe("consonant:stop");
  });
});

describe("E2 vowel-neighbor counts", () => {
  it("counts vowel neighbors and the consonants between vowels", () => {
    const phones = mapCmuTokens(["HH", "AE1", "P", "IY0"]);
    const tables = { vowelNext: histogram(), previousVowel: histogram(), interlude: histogram(), phonemes: histogram() };
    countNeighborEvents(tables, phones, 1);
    expect(tables.interlude.counts["1>0|æ [p] i:"]).toBe(1);
    expect(tables.vowelNext.counts["medial:1|æ p"]).toBe(1);
    expect(tables.vowelNext.counts["final:0|i: #"]).toBe(1);
  });

  it("fits ER rimes that X5 would withhold", () => {
    const rows = [root(["B", "ER1", "D"], "bird", 2)], original = structuredClone(rows);
    const counts = fitRawTables(rows, "surface");
    expect(rows).toEqual(original);
    assertSyllableSlotParity(counts);
    expect(counts.neighbor.phonemes.counts["ɚ"]).toBe(2);
    expect(counts.syllables.rime.counts["final:1|ɚ d"]).toBe(2);
    expect(counts.syllables.withheldRime.total).toBe(0);
  });
});

describe("E2 fold policy", () => {
  it("keeps identical stressed pronunciations in one fold", () => {
    const rows = [
      root(["AA1", "R", "K"], "arc", 1),
      root(["AA1", "R", "K"], "ark", 1),
      root(["K", "AE1", "T"], "cat", 1),
      root(["B", "AE1", "T"], "bat", 1),
      root(["HH", "AE1", "T"], "hat", 1),
      root(["S", "AE1", "T"], "sat", 1),
      root(["M", "AE1", "T"], "mat", 1),
      root(["P", "AE1", "T"], "pat", 1),
      root(["R", "AE1", "T"], "rat", 1),
      root(["F", "AE1", "T"], "fat", 1),
    ];
    expect(stressedPronunciationKey(rows[0].phones)).toBe(stressedPronunciationKey(rows[1].phones));
    const folds = splitMappedRoots(rows, "e2-pronunciation");
    expect(countPronunciationLeaks(folds.train, folds.heldOut)).toBe(0);
    const arcFold = (["train", "dev", "heldOut"] as const).find(name =>
      folds[name].some(row => row.source.spelling === "arc"));
    const arkFold = (["train", "dev", "heldOut"] as const).find(name =>
      folds[name].some(row => row.source.spelling === "ark"));
    expect(arcFold).toBe(arkFold);
    expect(subsampleMappedRoots(rows, 4, "e2-pronunciation")).toHaveLength(4);
  });
});

describe("E2 estimation methods", () => {
  it("grades every method on the same held-out population and reports zero-prob honestly", () => {
    const rows = [
      root(["HH", "AE1", "P", "IY0"], "happy", 1),
      root(["S", "IH1", "T", "IY0"], "city", 1),
      root(["L", "EH1", "M", "AH0", "N"], "lemon", 1),
      root(["M", "AH1", "N", "IY0"], "money", 1),
      root(["B", "AA1", "D", "IY0"], "body", 1),
      root(["T", "AY1", "G", "ER0"], "tiger", 1),
      root(["W", "AO1", "T", "ER0"], "water", 1),
      root(["B", "ER1", "D"], "bird", 1),
      root(["AH0", "B", "AW1", "T"], "about", 1),
      root(["K", "AE1", "T"], "cat", 1),
      root(["D", "AA1", "G"], "dog", 1),
      root(["F", "IH1", "SH"], "fish", 1),
    ];
    const folds = splitMappedRoots(rows, "a");
    expect([folds.train.length, folds.dev.length, folds.heldOut.length]).toEqual([8, 2, 2]);
    const heldOut = fitRawTables(folds.heldOut).neighbor;
    const comparison = compareEstimationMethods(fitRawTables(folds.train).neighbor, fitRawTables(folds.dev).neighbor, heldOut);
    expect(ALPHA_GRID).toContain(comparison.vowelNext.selectedAlpha["add-alpha"]);

    const scores = comparison.vowelNext.heldOut;
    expect(scores.raw.events).toBe(heldOut.vowelNext.total);
    expect(scores.raw).toMatchObject({ events: 4, coveredEvents: 1, zeroProbabilityEvents: 3, meanNats: "Infinity" });
    for (const smoothed of [scores["add-alpha"], scores["class-backoff"]]) {
      expect(smoothed).toMatchObject({ events: 4, coverage: 1, meanNats: expect.any(Number) });
    }
  });

  it("does not skip zero-probability events when averaging raw loss", () => {
    const train = fitRawTables([root(["K", "AE1", "T"], "cat", 1)]).neighbor;
    const heldOut = fitRawTables([root(["K", "AE1", "P"], "cap", 1)]).neighbor;
    const raw = estimateRaw(train.vowelNext, "vowelNext");
    const score = scoreHeldOut(raw, heldOut.vowelNext, "vowelNext");
    expect(score.events).toBe(heldOut.vowelNext.total);
    expect(score.zeroProbabilityEvents).toBeGreaterThan(0);
    expect(score.meanNats).toBe("Infinity");
    expect(score.coverage).toBeLessThan(1);
  });
});

describe("E2 fit CLI reproducibility", () => {
  it("writes byte-identical count files on two runs from the same mapped roots", async () => {
    const rows = [
      root(["HH", "AE1", "P", "IY0"], "happy", 2),
      root(["B", "ER1", "D"], "bird", 1),
    ];
    const dir = await mkdtemp(join(tmpdir(), "e2-fit-"));
    try {
      const mapped = join(dir, "mapped.jsonl");
      await writeFile(mapped, rows.map(row => JSON.stringify(row)).join("\n") + "\n");
      const out1 = join(dir, "run1");
      const out2 = join(dir, "run2");
      const run = (out: string) => execFileSync(process.execPath, [
        "--import", "tsx", "evaluation/corpus/fit-cli.ts",
        "--mapped-roots", mapped, "--out", out,
        "--skip-population-check", "--skip-estimation",
      ], { cwd: join(import.meta.dirname, "../.."), encoding: "utf8" });
      run(out1);
      run(out2);
      const a = await readFile(join(out1, "counts-surface.json"), "utf8");
      const b = await readFile(join(out2, "counts-surface.json"), "utf8");
      expect(a).toBe(b);
      const assumption = JSON.parse(await readFile(join(out1, "assumption.json"), "utf8"));
      expect(assumption.version).toBe(E2_FITTING_ASSUMPTION.version);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

describe("mapped-roots parser", () => {
  it("rejects empty input", () => {
    expect(() => parseMappedRootsJsonl("")).toThrow(/empty/i);
  });
});
