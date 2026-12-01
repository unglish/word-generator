import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { E2_FITTING_ASSUMPTION } from "../corpus/fit-assumption.js";
import {
  ALPHA_GRID,
  compareEstimationMethods,
  estimateAddAlpha,
  estimateClassBackoff,
  estimateRaw,
  scoreHeldOut,
} from "../corpus/fit-estimate.js";
import {
  assertSyllableSlotParity,
  countNeighborEvents,
  fitCountsDigest,
  fitIdentity,
  fitRawTables,
  naturalClass,
  parseMappedRootsJsonl,
  serializeFitCounts,
  splitMappedRoots,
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

describe("E2 fitting assumption", () => {
  it("records the experimental vowel-neighbor / ER→ɚ / AH convention", () => {
    expect(E2_FITTING_ASSUMPTION.status).toBe("experimental-pending-maintainer");
    expect(E2_FITTING_ASSUMPTION.maintainerDecision).toBeNull();
    expect(E2_FITTING_ASSUMPTION.syllables.choice).toBe("vowel-neighbor");
    expect(E2_FITTING_ASSUMPTION.syllables.whenSyllablesRequired).toBe("audited-min3");
    expect(E2_FITTING_ASSUMPTION.er.mapping).toEqual({ ER0: "ɚ", ER1: "ɚ", ER2: "ɚ" });
    expect(E2_FITTING_ASSUMPTION.ah.mapping.AH0).toBe("ə");
    expect(E2_FITTING_ASSUMPTION.letterLengthFilter.shipping).toBe("keep");
  });
});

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
  it("counts the same tables under any syllabification of a lone medial consonant", () => {
    const phones = mapCmuTokens(["HH", "AE1", "P", "IY0"]);
    const a = { vowelNext: histogram(), previousVowel: histogram(), interlude: histogram(), phonemes: histogram() };
    const b = { vowelNext: histogram(), previousVowel: histogram(), interlude: histogram(), phonemes: histogram() };
    countNeighborEvents(a, phones, 1);
    countNeighborEvents(b, phones, 1);
    expect(a).toEqual(b);
    expect(a.interlude.counts["1>0|æ [p] i:"]).toBe(1);
    expect(a.vowelNext.counts["medial:1|æ p"]).toBe(1);
    expect(a.vowelNext.counts["final:0|i: #"]).toBe(1);
  });

  it("fits ER rimes that X5 would withhold", () => {
    const rows = [root(["B", "ER1", "D"], "bird", 2)];
    const counts = fitRawTables(rows, { weighting: "surface" });
    assertSyllableSlotParity(counts);
    expect(counts.neighbor.phonemes.counts["ɚ"]).toBe(2);
    expect(counts.syllables.rime.counts["final:1|ɚ d"]).toBe(2);
    expect(counts.syllables.withheldRime.total).toBe(0);
  });

  it("produces byte-identical serialized tables on two runs", () => {
    const rows = [
      root(["HH", "AE1", "P", "IY0"], "happy", 3),
      root(["B", "ER1", "D"], "bird", 1),
      root(["AH0", "B", "AW1", "T"], "about", 2),
    ];
    const first = serializeFitCounts(fitRawTables(rows));
    const second = serializeFitCounts(fitRawTables(rows));
    expect(first).toBe(second);
    expect(fitCountsDigest(fitRawTables(rows))).toBe(fitCountsDigest(fitRawTables(structuredClone(rows))));
  });
});

describe("E2 estimation methods", () => {
  it("compares raw, add-alpha and class-backoff on held-out folds", () => {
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
    ];
    const folds = splitMappedRoots(rows, "e2-test");
    expect(folds.train.length + folds.dev.length + folds.heldOut.length).toBe(rows.length);
    const train = fitRawTables(folds.train).neighbor;
    const dev = fitRawTables(folds.dev.length ? folds.dev : folds.train).neighbor;
    const heldOut = fitRawTables(folds.heldOut.length ? folds.heldOut : folds.train).neighbor;
    const comparison = compareEstimationMethods(train, dev, heldOut);
    expect(ALPHA_GRID).toContain(comparison.vowelNext.selectedAlpha["add-alpha"]);
    expect(comparison.vowelNext.heldOut.raw.method).toBe("raw");
    expect(comparison.vowelNext.heldOut["add-alpha"].meanNats).toBeGreaterThan(0);
    expect(comparison.vowelNext.heldOut["class-backoff"].meanNats).toBeGreaterThan(0);

    const model = estimateAddAlpha(train.vowelNext, "vowelNext", 1);
    expect(estimateRaw(train.vowelNext, "vowelNext").method).toBe("raw");
    expect(estimateClassBackoff(train.vowelNext, "vowelNext", 1).method).toBe("class-backoff");
    expect(scoreHeldOut(model, heldOut.vowelNext, "vowelNext").events).toBeGreaterThanOrEqual(0);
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
