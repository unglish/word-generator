import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord, type LanguageConfig } from "../../index.js";
import { findExample } from "../../test-support/find-example.js";
import { expectSameWordsAndDraws } from "../../test-support/expect-same-draws.js";
import { verifyBaseSpellingEvidence } from "../spelling-evidence.js";

const controlConfig: LanguageConfig = {
  ...englishConfig,
  morphology: {
    ...englishConfig.morphology!,
    suffixes: englishConfig.morphology!.suffixes.map((suffix) => ({
      ...suffix,
      openFinalNucleusReplacements: undefined,
    })),
  },
};
const control = createGenerator(controlConfig);

const E_SUFFIXES = new Set(["ed", "er", "est", "ery"]);

describe("open root-final vowels before e-initial suffixes (boundary ae)", () => {
  it.each([
    { seed: 621100429, baseline: "tatiaed", expected: "taciered", ipa: "ˈtʰeɪ.ʃɚd", suffix: "ed", target: "ɚ" },
    { seed: 621100700, baseline: "counsaer", expected: "councier", ipa: "ˈkʰaʊn.si:.ɚ", suffix: "er", target: "i:" },
    { seed: 621104048, baseline: "bregiaest", expected: "breegeest", ipa: "ˈbri:.dʒi:.ɪst", suffix: "est", target: "i:" },
    { seed: 3179040, baseline: "minctaed", expected: "minktied", ipa: "ˈmɪŋk.tʰi:d", suffix: "ed", target: "i:" },
    { seed: 3001685, baseline: "dinctaed", expected: "dinctied", ipa: "ˈdɪŋk.tʰi:d", suffix: "ed", target: "i:" },
  ] as const)(
    "replaces open final /ə/ in seed $seed ($baseline → $expected) with consistent trace and evidence",
    ({ seed, baseline, expected, ipa, suffix, target }) => {
      expect(control.generateWord({ seed }).written.clean).toBe(baseline);

      const word = generateWord({ seed, trace: true });
      const plain = generateWord({ seed });
      const withoutTrace = { ...word };
      delete withoutTrace.trace;
      expect(withoutTrace).toEqual(plain);
      expect(word.written.clean).toBe(expected);
      expect(word.pronunciation).toBe(ipa);
      expect(word.written.clean).not.toContain("ae");

      const lexicalRoot = word.lexical!.root;
      const lastRootSyl = lexicalRoot.at(-1)!;
      expect(lastRootSyl.coda).toEqual([]);
      expect(lastRootSyl.nucleus.map((p) => p.sound)).toEqual([target]);

      const stage = word.trace!.stages.find((s) => s.name === "repairAffixBoundaryNucleus");
      expect(stage).toBeDefined();
      expect(stage!.before.at(-1)!.nucleus).toEqual(["ə"]);
      expect(stage!.after.at(-1)!.nucleus).toEqual([target]);

      expect(word.trace!.repairs).toContainEqual(
        expect.objectContaining({
          rule: "repairAffixBoundaryNucleus",
          before: "ə",
          after: target,
          detail: `replaced open final /ə/ before -${suffix}`,
          nucleusReplacement: expect.objectContaining({
            domain: "lexical-root",
            syllableIndex: lexicalRoot.length - 1,
            nucleusIndex: 0,
            coda: [],
            weighting: "configured-boundary",
          }),
        }),
      );

      const parts = word.trace!.morphology!.realization!.emittedParts;
      expect(parts.map((p) => p.text).join("")).toBe(expected);
      expect(parts.find((p) => p.role === "suffix")?.text).toBe(suffix);
      verifyBaseSpellingEvidence(word.trace!.baseSpelling!, englishConfig);
    },
  );

  it.each([
    [3179040, "minksaed", "minksied", "ˈmɪŋk.si:d"],
    [3001685, "dinksaed", "dinksied", "ˈdɪŋk.si:d"],
  ] as const)("applies the medial onset change before suffix repair for seed %i", (seed, original, vowelOnly, ipa) => {
    const neither = createGenerator({ ...controlConfig, medialOnsetAlternations: undefined });
    const vowels = createGenerator({ ...englishConfig, medialOnsetAlternations: undefined });
    expect(neither.generateWord({ seed }).written.clean).toBe(original);
    expect(vowels.generateWord({ seed })).toMatchObject({ written: { clean: vowelOnly }, pronunciation: ipa });

    const { trace } = generateWord({ seed, trace: true });
    const stages = trace!.stages.filter(s =>
      s.name === "alternateMedialOnset" || s.name === "repairAffixBoundaryNucleus");
    expect(stages.map(s => s.name)).toEqual(["alternateMedialOnset", "repairAffixBoundaryNucleus"]);
    expect(stages[0].after.at(-1)).toMatchObject({ onset: ["t"], nucleus: ["ə"] });
    expect(stages[1].after.at(-1)).toMatchObject({ onset: ["t"], nucleus: ["i:"] });
  });

  it("keeps morphology-off output and stage draws identical to the control", () => {
    for (let seed = 621100000; seed < 621100400; seed++) {
      expectSameWordsAndDraws(
        () => generateWord({ seed, morphology: false, trace: true }),
        () => control.generateWord({ seed, morphology: false, trace: true }),
        `morphology-off seed ${seed}`,
      );
    }
  });

  it("keeps tracing observational on repaired words", () => {
    for (const seed of [621100429, 621100700, 621104048, 3179040, 3001685]) {
      expectSameWordsAndDraws(
        () => generateWord({ seed, trace: true }),
        () => generateWord({ seed }),
        `seed ${seed}`,
      );
    }
  });

  it("preserves bare -a roots, -as plurals, and legitimate root-internal ae", () => {
    const bareA = findExample(
      (word) =>
        word.trace?.morphology?.template === "bare" &&
        word.written.clean.endsWith("a") &&
        word.lexical?.root.at(-1)?.coda.length === 0 &&
        word.lexical?.root.at(-1)?.nucleus[0]?.sound === "ə",
      { property: "a bare open-schwa -a root", limit: 300, firstSeed: 621100000 },
    );
    expect(bareA.word.written.clean).toBe(control.generateWord({ seed: bareA.seed }).written.clean);

    const pluralAs = findExample(
      (word) =>
        word.trace?.morphology?.suffix === "s" &&
        word.written.clean.endsWith("as") &&
        word.lexical?.root.at(-1)?.coda.length === 0 &&
        word.lexical?.root.at(-1)?.nucleus[0]?.sound === "ə",
      { property: "an open-schwa -a root with plural -s", limit: 500, firstSeed: 621100000 },
    );
    expect(pluralAs.word.written.clean).toBe(control.generateWord({ seed: pluralAs.seed }).written.clean);

    const internalAe = findExample(
      (word) => {
        const parts = word.trace?.morphology?.realization?.emittedParts;
        const root = parts?.find((part) => part.role === "root")?.text ?? word.written.clean;
        return root.includes("ae");
      },
      { property: "a legitimate root-internal ae spelling", limit: 2_000, firstSeed: 621100000 },
    );
    expect(internalAe.word.written.clean).toContain("ae");
  });

  it("respects onset-rime bans and secondary-stress bans when replacing open finals", () => {
    // An /r/ onset bans /ɚ/.
    const rCase = findExample(
      (word) => {
        const final = word.lexical?.root.at(-1);
        return E_SUFFIXES.has(word.trace?.morphology?.suffix ?? "") && final?.coda.length === 0 && !final.stress
          && final.nucleus[0]?.sound === "ə" && final.onset.at(-1)?.sound === "r";
      },
      { property: "a baseline /r/-onset open /ə/ root final before an e-suffix", limit: 2_000, firstSeed: 621100000, generator: control },
    );
    const rOnset = generateWord({ seed: rCase.seed, trace: true });
    const rRepair = rOnset.trace!.repairs.find((r) => r.rule === "repairAffixBoundaryNucleus");
    expect(rRepair).toMatchObject({
      before: "ə",
      after: "i:",
      nucleusReplacement: {
        eligibleCandidateEntries: 1,
        positivePairExclusions: 1,
      },
    });
    expect(rOnset.lexical!.root.at(-1)!.nucleus[0].sound).toBe("i:");

    // secondaryStressBan excludes /ɚ/.
    const aCase = findExample(
      (word) => {
        const final = word.lexical?.root.at(-1);
        return E_SUFFIXES.has(word.trace?.morphology?.suffix ?? "") && final?.coda.length === 0
          && final.stress === "ˌ" && final.nucleus[0]?.sound === "ɑ";
      },
      { property: "a baseline secondary-stressed open /ɑ/ root final before an e-suffix", limit: 8_000, firstSeed: 621100000, generator: control },
    );
    const secondaryA = generateWord({ seed: aCase.seed, trace: true });
    const secRepair = secondaryA.trace!.repairs.find((r) => r.rule === "repairAffixBoundaryNucleus");
    expect(secRepair).toMatchObject({ before: "ɑ" });
    expect(secRepair!.after).not.toBe("ɚ");
    expect(secondaryA.lexical!.root.at(-1)!.stress).toBe("ˌ");
  });

  it("applies the same configured boundary repair on the legacy-weighted root engine", () => {
    const legacyEngine = createGenerator({ ...englishConfig, rootEngine: "legacy-weighted" });
    const legacyControl = createGenerator({ ...controlConfig, rootEngine: "legacy-weighted" });
    const { seed, word } = findExample(
      (candidate) => candidate.trace?.repairs.some((r) => r.rule === "repairAffixBoundaryNucleus") ?? false,
      { property: "a boundary-repaired word on legacy-weighted", limit: 2_000, firstSeed: 621100000, generator: legacyEngine },
    );
    expect(word.written.clean).not.toBe(legacyControl.generateWord({ seed }).written.clean);
    expect(word.written.clean).not.toMatch(/a(ed|er|est|ery)$/);
    verifyBaseSpellingEvidence(word.trace!.baseSpelling!, englishConfig);
  });

  it("eliminates open /ə/ and /ɑ/ a+e joins while preserving suffix shares and avoiding rare-vowel spillover", { timeout: 60_000 }, () => {
    const start = 621_500_000;
    const count = 8_000;
    let baseBoundaryAe = 0;
    let candBoundaryAe = 0;
    let candOpenSchwaOrABoundaryAe = 0;
    let candInternalAe = 0;
    let baseBoundaryOe = 0;
    let candBoundaryOe = 0;
    const baseSuffixes = new Map<string, number>();
    const candSuffixes = new Map<string, number>();

    for (let i = 0; i < count; i++) {
      const seed = start + i;
      const bw = control.generateWord({ seed, trace: true });
      const cw = generateWord({ seed, trace: true });

      const bSuf = bw.trace!.morphology?.suffix ?? "";
      const cSuf = cw.trace!.morphology?.suffix ?? "";
      baseSuffixes.set(bSuf, (baseSuffixes.get(bSuf) ?? 0) + 1);
      candSuffixes.set(cSuf, (candSuffixes.get(cSuf) ?? 0) + 1);

      const bRoot = bw.trace!.morphology?.realization?.emittedParts.find((p) => p.role === "root")?.text ?? bw.written.clean;
      const cRoot = cw.trace!.morphology?.realization?.emittedParts.find((p) => p.role === "root")?.text ?? cw.written.clean;

      if (E_SUFFIXES.has(bSuf) && bRoot.endsWith("a")) baseBoundaryAe++;
      if (E_SUFFIXES.has(cSuf) && cRoot.endsWith("a")) {
        candBoundaryAe++;
        const last = cw.lexical!.root.at(-1)!;
        if (last.coda.length === 0 && (last.nucleus[0]?.sound === "ə" || last.nucleus[0]?.sound === "ɑ")) {
          candOpenSchwaOrABoundaryAe++;
        }
      }
      if (cRoot.includes("ae")) candInternalAe++;
      if (E_SUFFIXES.has(bSuf) && bRoot.endsWith("o")) baseBoundaryOe++;
      if (E_SUFFIXES.has(cSuf) && cRoot.endsWith("o")) candBoundaryOe++;
    }

    expect(baseBoundaryAe).toBeGreaterThan(20);
    expect(candOpenSchwaOrABoundaryAe).toBe(0);
    expect(candBoundaryAe).toBeLessThan(baseBoundaryAe * 0.2);
    expect(candInternalAe).toBeGreaterThan(5);
    expect(candBoundaryOe).toBeLessThanOrEqual(baseBoundaryOe + 3);
    for (const suffix of ["ed", "er", "est", "s", "ing"]) {
      expect(candSuffixes.get(suffix)).toBe(baseSuffixes.get(suffix));
    }
  });
});
