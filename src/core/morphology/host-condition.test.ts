import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord, type LanguageConfig } from "../../index.js";
import type { Affix } from "../../config/language.js";
import type { Word } from "../../types.js";
import { findExample } from "../../test-support/find-example.js";
import { expectSameWordsAndDraws } from "../../test-support/expect-same-draws.js";
import { verifyBaseSpellingEvidence } from "../spelling-evidence.js";
import type { SyllableSnapshot } from "../trace.js";

// English Latinate vowel-initial suffixes take a closed root syllable or a
// final /ɚ/ (#462). A root that fails is given a suffix from the same pool
// that fits, drawn in preview_morphology.

const LATINATE = new Set(["ous", "ive", "al", "ity", "ist", "ize", "ism", "ary", "ory", "ery", "ian", "ial", "ation", "ition", "ution"]);
const NATIVE_VOWEL_INITIAL = new Set(["ing", "ed", "er", "est", "able"]);
const SUFFIXED = { bare: 0, prefixed: 0, suffixed: 100, both: 0 };
const PREFIXED = { bare: 0, prefixed: 100, suffixed: 0, both: 0 };

const morphology = englishConfig.morphology!;

function withoutHostConditions(config: LanguageConfig): LanguageConfig {
  const strip = (affix: Affix): Affix => ({ ...affix, hostCondition: undefined });
  return {
    ...config,
    morphology: {
      ...config.morphology!,
      prefixes: config.morphology!.prefixes.map(strip),
      suffixes: config.morphology!.suffixes.map(strip),
    },
  };
}

function englishWithSuffixes(suffixes: Affix[]): LanguageConfig {
  return { ...englishConfig, morphology: { ...morphology, suffixes, templateWeights: SUFFIXED } };
}

function englishSuffix(written: string): Affix {
  const suffix = morphology.suffixes.find((affix) => affix.written === written);
  if (!suffix) throw new Error(`English has no -${written}`);
  return suffix;
}

/** The root as the host check read it: before boundary nucleus repair or assembly. */
function hostRoot(word: Word): SyllableSnapshot[] {
  const stage = word.trace!.stages.find((snapshot) => snapshot.name === "repairAffixBoundaryNucleus")
    ?? word.trace!.stages.find((snapshot) => snapshot.name === "assembleMorphology");
  if (!stage) throw new Error("An affixed word records its assembly");
  return stage.before;
}

function isOpenNonRhotic(codaLength: number, nucleusSounds: readonly string[]): boolean {
  return codaLength === 0 && !nucleusSounds.every((sound) => sound === "ɚ");
}

function isOpenRhotic(syllable: SyllableSnapshot): boolean {
  return syllable.coda.length === 0 && syllable.nucleus.length > 0 && syllable.nucleus.every((sound) => sound === "ɚ");
}

const suffixOf = (word: Word) => word.trace?.morphology?.suffix ?? "";
const hasSuffix = (word: Word) => suffixOf(word) !== "" && word.trace?.morphology?.template !== "bare";

describe("affix hostCondition (#462)", () => {
  it("keeps Latinate vowel suffixes off open non-/ɚ/ roots over 20,000 seeds", { timeout: 120_000 }, () => {
    const suffixed = Array.from({ length: 20_000 }, (_, index) => generateWord({ seed: 462_000_000 + index, trace: true }))
      .filter(hasSuffix)
      .map((word) => ({
        word,
        suffix: suffixOf(word),
        host: hostRoot(word).at(-1)!,
        finalLexical: word.lexical!.root.at(-1)!,
      }));
    const violations = suffixed
      .filter(({ suffix, host }) => LATINATE.has(suffix) && isOpenNonRhotic(host.coda.length, host.nucleus))
      .map(({ word, suffix }) => `${word.written.clean} (-${suffix})`);
    const lexicalViolations = suffixed
      .filter(({ suffix, finalLexical }) =>
        LATINATE.has(suffix) && isOpenNonRhotic(finalLexical.coda.length, finalLexical.nucleus.map(({ sound }) => sound)))
      .map(({ word, suffix }) => `${word.written.clean} (-${suffix})`);
    const latinateAfterRhotic = suffixed.filter(({ suffix, host }) => LATINATE.has(suffix) && isOpenRhotic(host));
    const nativeAfterOpen = suffixed.filter(({ suffix, host }) => NATIVE_VOWEL_INITIAL.has(suffix) && isOpenNonRhotic(host.coda.length, host.nucleus));

    expect(violations).toEqual([]);
    expect(lexicalViolations).toEqual([]);
    expect(latinateAfterRhotic.length).toBeGreaterThan(0);
    expect(new Set(nativeAfterOpen.map(({ suffix }) => suffix))).toEqual(NATIVE_VOWEL_INITIAL);
  });

  it("records a redraw in the public trace without changing draws when traced", () => {
    const { word, options } = findExample(
      (candidate) => candidate.trace?.morphology?.hostRedraws?.some((redraw) =>
        redraw.boundary === "root-suffix" && LATINATE.has(redraw.planned)) ?? false,
      { property: "a Latinate suffix redrawn on an open root", limit: 2_000, firstSeed: 462_100_000 },
    );
    const morphologyTrace = word.trace!.morphology!;
    const [redraw] = morphologyTrace.hostRedraws!;
    const hostFinal = hostRoot(word).at(-1)!;
    expect(morphologyTrace.hostRedraws).toHaveLength(1);
    expect(redraw).toMatchObject({ boundary: "root-suffix", outcome: "redrawn", compatibleCount: 11 });
    expect(LATINATE.has(redraw.planned)).toBe(true);
    expect(LATINATE.has(redraw.selected)).toBe(false);
    expect(redraw.selected).toBe(morphologyTrace.suffix);
    expect(morphologyTrace.realization!.suffix!.planned.written).toBe(redraw.selected);
    expect(isOpenNonRhotic(hostFinal.coda.length, hostFinal.nucleus)).toBe(true);
    verifyBaseSpellingEvidence(word.trace!.baseSpelling!, englishConfig);
    expectSameWordsAndDraws(
      () => generateWord(options),
      () => generateWord({ ...options, trace: false }),
      `seed ${options.seed}`,
    );
  });

  it("repairs the root for the redrawn suffix's own boundary rules", () => {
    const generator = createGenerator(englishWithSuffixes([englishSuffix("al"), englishSuffix("ed")]));
    const { word, options } = findExample(
      (candidate) => candidate.trace?.morphology?.hostRedraws?.[0]?.planned === "al"
        && candidate.trace.repairs.some((repair) => repair.rule === "repairAffixBoundaryNucleus" && repair.before === "ə"),
      { generator, property: "-al redrawn to -ed on an open /ə/ root", limit: 3_000, firstSeed: 462_200_000 },
    );
    expect(word.trace!.morphology!.hostRedraws).toEqual([
      { boundary: "root-suffix", planned: "al", selected: "ed", compatibleCount: 1, outcome: "redrawn" },
    ]);
    expect(word.trace!.morphology!.suffix).toBe("ed");
    expect(word.trace!.repairs).toContainEqual(expect.objectContaining({
      rule: "repairAffixBoundaryNucleus",
      before: "ə",
      detail: "replaced open final /ə/ before -ed",
    }));
    expect(word.lexical!.root.at(-1)!.nucleus.map(({ sound }) => sound)).not.toEqual(["ə"]);
    expect(word.written.clean).not.toMatch(/aed$/);
    verifyBaseSpellingEvidence(word.trace!.baseSpelling!, englishConfig);
    expectSameWordsAndDraws(() => generator.generateWord(options), () => generator.generateWord({ ...options, trace: false }), `seed ${options.seed}`);
  });

  it.each([
    { name: "a pool with no other suffix", suffixes: [englishSuffix("ary")] },
    { name: "a pool whose only fitting suffix has zero weight", suffixes: [englishSuffix("ary"), { ...englishSuffix("ing"), frequency: 0 }] },
  ])("keeps the planned suffix and draws nothing more in $name", ({ suffixes }) => {
    const config = englishWithSuffixes(suffixes);
    const generator = createGenerator(config);
    const control = createGenerator(withoutHostConditions(config));
    const { word, options } = findExample(
      (candidate) => candidate.trace?.morphology?.hostRedraws !== undefined,
      { generator, property: "-ary planned on an open non-/ɚ/ root", limit: 1_000, firstSeed: 462_300_000 },
    );
    expect(word.trace!.morphology!.hostRedraws).toEqual([
      { boundary: "root-suffix", planned: "ary", selected: "ary", compatibleCount: 0, outcome: "fallback" },
    ]);
    expect(word.trace!.morphology!.suffix).toBe("ary");
    const hostFinal = hostRoot(word).at(-1)!;
    expect(isOpenNonRhotic(hostFinal.coda.length, hostFinal.nucleus)).toBe(true);
    // Same words and the same draws in every stage stream, preview_morphology included.
    expectSameWordsAndDraws(() => generator.generateWord(options), () => control.generateWord({ seed: options.seed }), `seed ${options.seed}`);
  });

  it("redraws a prefix against the root's first syllable", () => {
    const [un, re, dis] = ["un", "re", "dis"].map((written) => morphology.prefixes.find((affix) => affix.written === written)!);
    const generator = createGenerator({
      ...englishConfig,
      morphology: {
        ...morphology,
        prefixes: [{ ...un, hostCondition: [{ stress: ["unstressed"] }] }, re, dis],
        templateWeights: PREFIXED,
      },
    });
    const { word, options } = findExample(
      (candidate) => candidate.trace?.morphology?.hostRedraws !== undefined,
      { generator, property: "un- redrawn on a stressed first root syllable", limit: 1_000, firstSeed: 462_400_000 },
    );
    const morphologyTrace = word.trace!.morphology!;
    const [redraw] = morphologyTrace.hostRedraws!;
    expect(morphologyTrace.hostRedraws).toHaveLength(1);
    expect(redraw).toMatchObject({ boundary: "prefix-root", planned: "un", compatibleCount: 2, outcome: "redrawn" });
    expect(["re", "dis"]).toContain(redraw.selected);
    expect(morphologyTrace.prefix).toBe(redraw.selected);
    expect(morphologyTrace.realization!.prefix!.planned.written).toBe(redraw.selected);
    expect(hostRoot(word)[0].stress).toBeDefined();
    expectSameWordsAndDraws(() => generator.generateWord(options), () => generator.generateWord({ ...options, trace: false }), `seed ${options.seed}`);

    const stressedUn = Array.from({ length: 1_000 }, (_, index) => generator.generateWord({ seed: 462_410_000 + index, trace: true }))
      .filter((candidate) => candidate.trace!.morphology!.prefix === "un" && hostRoot(candidate)[0].stress !== undefined)
      .map((candidate) => candidate.written.clean);
    expect(stressedUn).toEqual([]);
  });

  it("applies on the legacy-weighted root engine", { timeout: 120_000 }, () => {
    const generator = createGenerator({ ...englishConfig, rootEngine: "legacy-weighted" });
    const violations = Array.from({ length: 5_000 }, (_, index) => generator.generateWord({ seed: 462_500_000 + index, trace: true }))
      .filter((word) => {
        if (!hasSuffix(word) || !LATINATE.has(suffixOf(word))) return false;
        const host = hostRoot(word).at(-1)!;
        return isOpenNonRhotic(host.coda.length, host.nucleus);
      })
      .map((word) => `${word.written.clean} (-${suffixOf(word)})`);
    expect(violations).toEqual([]);

    const { word } = findExample(
      (candidate) => candidate.trace?.morphology?.hostRedraws?.[0]?.outcome === "redrawn",
      { generator, property: "a Latinate suffix redrawn on legacy-weighted", limit: 2_000, firstSeed: 462_500_000 },
    );
    const [redraw] = word.trace!.morphology!.hostRedraws!;
    expect(LATINATE.has(redraw.planned)).toBe(true);
    expect(word.trace!.morphology!.suffix).toBe(redraw.selected);
    verifyBaseSpellingEvidence(word.trace!.baseSpelling!, englishConfig);
  });

  describe("identity with the conditions removed", () => {
    const control = createGenerator(withoutHostConditions(englishConfig));

    it("leaves morphology-off words and draws unchanged", () => {
      for (let seed = 462_600_000; seed < 462_600_300; seed++) {
        expectSameWordsAndDraws(
          () => generateWord({ seed, morphology: false, trace: true }),
          () => control.generateWord({ seed, morphology: false, trace: true }),
          `seed ${seed}`,
        );
      }
    });

    it("leaves words whose one root attempt fits its affixes unchanged", { timeout: 120_000 }, () => {
      // With one attempt and no redraw, no attempt read a host condition's outcome.
      const fitting = Array.from({ length: 1_500 }, (_, index) => 462_700_000 + index)
        .map((seed) => ({ seed, word: generateWord({ seed, trace: true }) }))
        .filter(({ word }) => word.trace!.attempts === 0 && word.trace!.morphology?.hostRedraws === undefined);
      for (const { seed } of fitting) {
        expectSameWordsAndDraws(
          () => generateWord({ seed, trace: true }),
          () => control.generateWord({ seed, trace: true }),
          `seed ${seed}`,
        );
      }
      expect(fitting.filter(({ word }) => LATINATE.has(suffixOf(word))).length).toBeGreaterThan(0);
    });
  });
});
