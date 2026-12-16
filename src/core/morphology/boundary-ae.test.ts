import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord, type LanguageConfig } from "../../index.js";
import { findExample, searchSeeds } from "../../test-support/find-example.js";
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
  // Measured over seeds 621,100,000..621,129,999: a repaired open /ə/ the control
  // spells a came every ~300 words before -ed as /i:/, ~540 before -ed as /ɚ/,
  // ~880 before -er and ~3,750 before -est (largest gap 8,503).
  it.each([
    { suffix: "ed", target: "ɚ", ending: /ɚd$/, limit: 3_000 },
    { suffix: "er", target: "i:", ending: /i:\.ɚ$/, limit: 12_000 },
    { suffix: "est", target: "i:", ending: /i:\.[ɪə]st$/, limit: 15_000 },
    { suffix: "ed", target: "i:", ending: /i:d$/, limit: 2_000 },
  ] as const)(
    "replaces open final /ə/ spelled a before -$suffix with /$target/ with consistent trace and evidence",
    ({ suffix, target, ending, limit }) => {
      const { seed, word } = searchSeeds(
        { property: `an open /ə/ root final spelled a and repaired to /${target}/ before -${suffix}`, limit, firstSeed: 621100000 },
        (seed) => {
          const candidate = generateWord({ seed, trace: true });
          const repaired = candidate.trace!.morphology?.suffix === suffix
            && candidate.trace!.repairs.some((r) => r.rule === "repairAffixBoundaryNucleus" && r.before === "ə" && r.after === target);
          return repaired && control.generateWord({ seed }).written.clean.endsWith(`a${suffix}`) ? { seed, word: candidate } : undefined;
        },
      );
      expectSameWordsAndDraws(() => generateWord({ seed, trace: true }), () => generateWord({ seed }), `seed ${seed}`);
      expect(word.written.clean).not.toMatch(new RegExp(`a${suffix}$`));
      expect(word.pronunciation).toMatch(ending);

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
      expect(parts.map((p) => p.text).join("")).toBe(word.written.clean);
      expect(parts.find((p) => p.role === "suffix")?.text).toBe(suffix);
      verifyBaseSpellingEvidence(word.trace!.baseSpelling!, englishConfig);
    },
  );

  it("applies the medial onset change before suffix repair", () => {
    const eSuffixes = englishConfig.morphology!.suffixes.filter((suffix) => E_SUFFIXES.has(suffix.written));
    const closureFixture: LanguageConfig = {
      ...englishConfig,
      clusterLimits: { ...englishConfig.clusterLimits!, attestedCodas: [["ŋ", "k"]] },
      generationWeights: {
        ...englishConfig.generationWeights,
        codaLength: { ...englishConfig.generationWeights.codaLength, zeroWeightMidWord: 6000 },
      },
      morphology: {
        ...englishConfig.morphology!,
        suffixes: eSuffixes,
        templateWeights: { bare: 0, prefixed: 0, suffixed: 1, both: 0 },
      },
    };
    const controlFixture: LanguageConfig = {
      ...closureFixture,
      morphology: {
        ...closureFixture.morphology!,
        suffixes: eSuffixes.map((suffix) => ({ ...suffix, openFinalNucleusReplacements: undefined })),
      },
    };
    const { seed, word } = findExample(
      (candidate) => {
        const stages = candidate.trace!.stages;
        const onset = stages.find(s => s.name === "alternateMedialOnset");
        return !!onset && onset.before.at(-1)!.onset.join() === "s"
          && stages.some(s => s.name === "repairAffixBoundaryNucleus");
      },
      {
        generator: createGenerator(closureFixture),
        property: "a medial onset change and a suffix boundary repair in one root-final syllable",
        limit: 2_000,
        firstSeed: 11_800,
      },
    );
    const neither = createGenerator({ ...controlFixture, medialOnsetAlternations: undefined }).generateWord({ seed });
    const vowels = createGenerator({ ...closureFixture, medialOnsetAlternations: undefined }).generateWord({ seed });
    expect(neither.lexical!.root.at(-1)).toMatchObject({ onset: [{ sound: "s" }], nucleus: [{ sound: "ə" }] });
    expect(neither.pronunciation).toContain("ŋk.s");

    const stages = word.trace!.stages.filter(s =>
      s.name === "alternateMedialOnset" || s.name === "repairAffixBoundaryNucleus");
    expect(stages.map(s => s.name)).toEqual(["alternateMedialOnset", "repairAffixBoundaryNucleus"]);
    expect(stages[0].after.at(-1)).toMatchObject({ onset: ["t"], nucleus: ["ə"] });
    const [repaired] = stages[1].after.at(-1)!.nucleus;
    expect(repaired).not.toBe("ə");
    expect(stages[1].after.at(-1)!.onset).toEqual(["t"]);

    expect(vowels.lexical!.root.at(-1)).toMatchObject({ onset: [{ sound: "s" }], nucleus: [{ sound: repaired }] });
    expect(vowels.pronunciation).toContain("ŋk.s");
    expect(word.pronunciation).toMatch(/ŋk\.t/);
    expect(word.written.clean).not.toBe(vowels.written.clean);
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
      { property: "a baseline /r/-onset open /ə/ root final before an e-suffix", limit: 15_000, firstSeed: 621100000, generator: control },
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

    // secondaryStressBan excludes /ɚ/; force e-suffixes so secondary open final /ɑ/ occurs quickly.
    const eSuffixes = englishConfig.morphology!.suffixes.filter((suffix) => E_SUFFIXES.has(suffix.written));
    const engESuf = createGenerator({
      ...englishConfig,
      morphology: { ...englishConfig.morphology!, suffixes: eSuffixes, templateWeights: { bare: 0, prefixed: 0, suffixed: 1, both: 0 } },
    });
    const ctrlESuf = createGenerator({
      ...englishConfig,
      morphology: { ...controlConfig.morphology!, suffixes: eSuffixes.map((suffix) => ({ ...suffix, openFinalNucleusReplacements: undefined })), templateWeights: { bare: 0, prefixed: 0, suffixed: 1, both: 0 } },
    });
    const aCase = findExample(
      (word) => {
        const final = word.lexical?.root.at(-1);
        return final?.coda.length === 0 && final.stress === "ˌ" && final.nucleus[0]?.sound === "ɑ";
      },
      // Start at 10_000 to skip seed 397 where selectedAttempt changes under engESuf, landing cleanly on seed 11259.
      { property: "a baseline secondary-stressed open /ɑ/ root final before an e-suffix", limit: 5_000, firstSeed: 10_000, generator: ctrlESuf },
    );
    const secondaryA = engESuf.generateWord({ seed: aCase.seed, trace: true });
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
    const count = 12_000;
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
