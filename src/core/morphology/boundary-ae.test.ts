import { describe, expect, it } from "vitest";
import type { OpenFinalNucleusReplacement } from "../../config/language.js";
import { createGenerator, englishConfig, generateWord, type LanguageConfig } from "../../index.js";
import { findExample, searchSeeds } from "../../test-support/find-example.js";
import { expectSameWordsAndDraws } from "../../test-support/expect-same-draws.js";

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

// Default English rules out -ed and -ing after an open /ə/ and rarely picks
// -er or -est there (#658), which leaves few words to repair. Turn that choice
// off on both sides where a test needs many of them.
const withoutSuffixChoice = (config: LanguageConfig) => createGenerator({
  ...config,
  morphology: { ...config.morphology!, fittedSuffixes: undefined },
});
const repairing = withoutSuffixChoice(englishConfig);
const unrepaired = withoutSuffixChoice(controlConfig);

const E_SUFFIXES = new Set(["ed", "er", "est", "ery"]);

describe("open root-final vowels before e-initial suffixes (boundary ae)", () => {
  // Across seeds 621,100,000..621,129,999 the control spelled an open /ə/ as a
  // in 15 repairs to /ɚ/ before -ing. The first came after 5,764 draws.
  it.each([
    { suffix: "ed", target: "ɚ", ending: /ɚd$/, limit: 20_000 },
    { suffix: "er", target: "i:", ending: /i:\.ɚ$/, limit: 12_000 },
    { suffix: "est", target: "i:", ending: /i:\.[ɪə]st$/, limit: 40_000 },
    { suffix: "ed", target: "i:", ending: /i:d$/, limit: 2_000 },
    { suffix: "ing", target: "ɚ", ending: /ɚ\.ɪŋ$/, limit: 8_000 },
    { suffix: "ing", target: "i:", ending: /i:\.ɪŋ$/, limit: 12_000 },
  ] as const)(
    "replaces open final /ə/ spelled a before -$suffix with /$target/ with consistent trace and evidence",
    ({ suffix, target, ending, limit }) => {
      const { seed, word } = searchSeeds(
        { property: `an open /ə/ root final spelled a and repaired to /${target}/ before -${suffix}`, limit, firstSeed: 621100000 },
        (seed) => {
          const candidate = repairing.generateWord({ seed, trace: true });
          const repaired = candidate.trace!.morphology?.suffix === suffix
            && candidate.trace!.repairs.some((r) => r.rule === "repairAffixBoundaryNucleus" && r.before === "ə" && r.after === target);
          return repaired && unrepaired.generateWord({ seed }).written.clean.endsWith(`a${suffix}`) ? { seed, word: candidate } : undefined;
        },
      );
      expectSameWordsAndDraws(() => repairing.generateWord({ seed, trace: true }), () => repairing.generateWord({ seed }), `seed ${seed}`);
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
    },
  );

  it.each([
    { target: "ɚ", ending: /ɚ\.ə\.bəl$/ },
    { target: "i:", ending: /i:\.ə\.bəl$/ },
  ] as const)(
    "replaces open final /ə/ spelled a before -able with /$target/",
    ({ target, ending }) => {
      const morphology = englishConfig.morphology!;
      const ableOnly = createGenerator({
        ...englishConfig,
        morphology: {
          ...morphology,
          suffixes: morphology.suffixes.filter((affix) => affix.written === "able"),
          templateWeights: { bare: 0, prefixed: 0, suffixed: 100, both: 0 },
        },
      });
      const ableControl = createGenerator({
        ...controlConfig,
        morphology: {
          ...controlConfig.morphology!,
          suffixes: controlConfig.morphology!.suffixes.filter((affix) => affix.written === "able"),
          templateWeights: { bare: 0, prefixed: 0, suffixed: 100, both: 0 },
        },
      });
      const { seed, word } = searchSeeds(
        { property: `an open /ə/ root final spelled a and repaired to /${target}/ before -able`, limit: 2_000, firstSeed: 621100000 },
        (seed) => {
          const candidate = ableOnly.generateWord({ seed, trace: true });
          const repaired = candidate.trace!.morphology?.suffix === "able"
            && candidate.trace!.repairs.some((r) => r.rule === "repairAffixBoundaryNucleus" && r.before === "ə" && r.after === target);
          return repaired && ableControl.generateWord({ seed }).written.clean.endsWith("aable") ? { seed, word: candidate } : undefined;
        },
      );
      expectSameWordsAndDraws(() => ableOnly.generateWord({ seed, trace: true }), () => ableOnly.generateWord({ seed }), `seed ${seed}`);
      expect(word.written.clean).not.toMatch(/aable$/);
      expect(word.pronunciation).toMatch(ending);
      expect(word.lexical!.root.at(-1)!.nucleus.map((p) => p.sound)).toEqual([target]);
      expect(word.trace!.repairs).toContainEqual(
        expect.objectContaining({
          rule: "repairAffixBoundaryNucleus",
          before: "ə",
          after: target,
          detail: "replaced open final /ə/ before -able",
        }),
      );
    },
  );

  it("repairs open final /ə/ when a Latinate suffix redraws to -ing (#462)", () => {
    const { seed, word } = searchSeeds(
      { property: "an open /ə/ root redrawn to -ing and repaired before spelling", limit: 1_000, firstSeed: 60_000 },
      (seed) => {
        const candidate = repairing.generateWord({ seed, trace: true });
        const redrawnToIng = candidate.trace?.morphology?.hostRedraws?.[0]?.selected === "ing"
          && candidate.trace.repairs.some((r) => r.rule === "repairAffixBoundaryNucleus" && r.before === "ə");
        return redrawnToIng && unrepaired.generateWord({ seed }).written.clean.endsWith("aing")
          ? { seed, word: candidate } : undefined;
      },
    );
    expect(unrepaired.generateWord({ seed }).written.clean).toMatch(/aing$/);
    expect(word.written.clean).not.toMatch(/aing$/);
    expect(word.lexical!.root.at(-1)!.nucleus[0].sound).not.toBe("ə");
    expect(word.trace!.morphology!.hostRedraws![0].selected).toBe("ing");
    expectSameWordsAndDraws(() => repairing.generateWord({ seed, trace: true }), () => repairing.generateWord({ seed }), `seed ${seed}`);
  });

  it("applies the medial onset change before suffix repair", () => {
    const eSuffixes = englishConfig.morphology!.suffixes.filter((suffix) => E_SUFFIXES.has(suffix.written));
    const closureFixture: LanguageConfig = {
      ...englishConfig,
      phonology: {
        ...englishConfig.phonology,
        clusterLimits: { ...englishConfig.phonology.clusterLimits!, attestedCodas: [["ŋ", "k"]] },
      },
      root: {
        ...englishConfig.root,
        generationWeights: {
          ...englishConfig.root.generationWeights,
          codaLength: { ...englishConfig.root.generationWeights.codaLength, zeroWeightMidWord: 6000 },
        },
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
    const neither = createGenerator({ ...controlFixture, root: { ...controlFixture.root, medialOnsetAlternations: undefined } }).generateWord({ seed });
    const vowels = createGenerator({ ...closureFixture, root: { ...closureFixture.root, medialOnsetAlternations: undefined } }).generateWord({ seed });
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
      { property: "a bare open-schwa -a root", limit: 2_000, firstSeed: 621100000 },
    );
    expect(bareA.word.written.clean).toBe(control.generateWord({ seed: bareA.seed }).written.clean);

    const pluralAs = findExample(
      (word) =>
        word.trace?.morphology?.suffix === "s" &&
        word.written.clean.endsWith("as") &&
        word.lexical?.root.at(-1)?.coda.length === 0 &&
        word.lexical?.root.at(-1)?.nucleus[0]?.sound === "ə",
      { property: "an open-schwa -a root with plural -s", limit: 2_000, firstSeed: 621100000 },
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
      { property: "a baseline /r/-onset open /ə/ root final before an e-suffix", limit: 15_000, firstSeed: 621100000, generator: unrepaired },
    );
    const rOnset = repairing.generateWord({ seed: rCase.seed, trace: true });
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

  /** Only words in -ing, with one replacement for a final /ə/. */
  function onlyIng(replacement: OpenFinalNucleusReplacement["replacements"][number]) {
    const { suffixes, ...morphology } = englishConfig.morphology!;
    const ing = suffixes.find(({ written }) => written === "ing")!;
    return createGenerator({
      ...englishConfig,
      morphology: {
        ...morphology,
        fittedSuffixes: undefined,
        templateWeights: { bare: 0, prefixed: 0, suffixed: 1, both: 0 },
        suffixes: [{ ...ing, openFinalNucleusReplacements: [{ sources: ["ə"], replacements: [replacement] }] }],
      },
    });
  }
  const closing = onlyIng(["ə", 1, ["r"]]);

  it("adds the consonants a replacement brings, except after an onset that bans them", () => {
    const { word } = findExample(
      ({ trace }) => trace!.repairs.some(({ rule }) => rule === "repairAffixBoundaryNucleus"),
      { property: "an open /ə/ closed with /r/ before -ing", limit: 1_000, generator: closing },
    );
    expect(word.lexical!.root.at(-1)).toMatchObject({ nucleus: [{ sound: "ə" }], coda: [{ sound: "r" }] });
    expect(word.written.clean).toMatch(/r+ing$/);
    expect(word.trace!.repairs).toContainEqual(expect.objectContaining({
      rule: "repairAffixBoundaryNucleus",
      before: "ə",
      after: "ə r",
      nucleusReplacement: expect.objectContaining({ coda: ["r"], edges: { initial: false, final: false } }),
    }));

    findExample(({ lexical }) => {
      const { onset, nucleus, coda } = lexical!.root.at(-1)!;
      return onset.at(-1)?.sound === "r" && nucleus[0].sound === "ə" && !coda.length;
    }, { property: "an open /ə/ kept after an /r/ onset", limit: 5_000, generator: closing });
  });

  it("keeps the root those consonants join, which is then longer than planned", () => {
    const traces = ({ generateWord }: Pick<typeof closing, "generateWord">) =>
      Array.from({ length: 1_000 }, (_, seed) => generateWord({ seed, trace: true }).trace!);
    const closed = traces(closing);
    expect(closed.filter(({ repairs }) => repairs.some(({ after }) => after === "ə r")).length).toBeGreaterThan(5);
    expect(closed.map(({ attempts }) => attempts)).toEqual(traces(onlyIng(["i:", 1])).map(({ attempts }) => attempts));
  });

  it("eliminates open /ə/ and /ɑ/ a+V joins while preserving suffix shares and avoiding rare-vowel spillover", { timeout: 60_000 }, () => {
    const start = 621_500_000;
    // The first 12,000 control words now include just ten a+ing joins.
    // Sample twice as many to keep testing the same minimum number of joins.
    const count = 24_000;
    let baseBoundaryAe = 0;
    let candBoundaryAe = 0;
    let candOpenSchwaOrABoundaryAe = 0;
    let baseBoundaryAing = 0;
    let candOpenSchwaOrABoundaryAing = 0;
    let candOpenSchwaOrABoundaryAable = 0;
    let candYing = 0;
    let candOtherOpenIng = 0;
    let candInternalAe = 0;
    let baseBoundaryOe = 0;
    let candBoundaryOe = 0;
    const baseSuffixes = new Map<string, number>();
    const candSuffixes = new Map<string, number>();
    const baseNonRedrawnSuffixes = new Map<string, number>();
    const candNonRedrawnSuffixes = new Map<string, number>();

    for (let i = 0; i < count; i++) {
      const seed = start + i;
      const bw = unrepaired.generateWord({ seed, trace: true });
      const cw = repairing.generateWord({ seed, trace: true });

      const bSuf = bw.trace!.morphology?.suffix ?? "";
      const cSuf = cw.trace!.morphology?.suffix ?? "";
      baseSuffixes.set(bSuf, (baseSuffixes.get(bSuf) ?? 0) + 1);
      candSuffixes.set(cSuf, (candSuffixes.get(cSuf) ?? 0) + 1);
      if (!bw.trace!.morphology?.hostRedraws?.length) {
        baseNonRedrawnSuffixes.set(bSuf, (baseNonRedrawnSuffixes.get(bSuf) ?? 0) + 1);
      }
      if (!cw.trace!.morphology?.hostRedraws?.length) {
        candNonRedrawnSuffixes.set(cSuf, (candNonRedrawnSuffixes.get(cSuf) ?? 0) + 1);
      }

      const bRoot = bw.trace!.morphology?.realization?.emittedParts.find((p) => p.role === "root")?.text ?? bw.written.clean;
      const cRoot = cw.trace!.morphology?.realization?.emittedParts.find((p) => p.role === "root")?.text ?? cw.written.clean;
      const cLast = cw.lexical!.root.at(-1)!;
      const isOpenSchwaOrA = cLast.coda.length === 0 && (cLast.nucleus[0]?.sound === "ə" || cLast.nucleus[0]?.sound === "ɑ");

      if (E_SUFFIXES.has(bSuf) && bRoot.endsWith("a")) baseBoundaryAe++;
      if (E_SUFFIXES.has(cSuf) && cRoot.endsWith("a")) {
        candBoundaryAe++;
        if (isOpenSchwaOrA) candOpenSchwaOrABoundaryAe++;
      }
      if (bSuf === "ing" && bRoot.endsWith("a")) baseBoundaryAing++;
      if (cSuf === "ing" && cRoot.endsWith("a") && isOpenSchwaOrA) candOpenSchwaOrABoundaryAing++;
      if (cSuf === "able" && cRoot.endsWith("a") && isOpenSchwaOrA) candOpenSchwaOrABoundaryAable++;
      if (cSuf === "ing" && cLast.coda.length === 0) {
        if (cw.written.clean.endsWith("ying")) candYing++;
        else if (/(ay|ow|ee)ing$/.test(cw.written.clean)) candOtherOpenIng++;
      }
      if (cRoot.includes("ae")) candInternalAe++;
      if (E_SUFFIXES.has(bSuf) && bRoot.endsWith("o")) baseBoundaryOe++;
      if (E_SUFFIXES.has(cSuf) && cRoot.endsWith("o")) candBoundaryOe++;
    }

    expect(baseBoundaryAe).toBeGreaterThan(20);
    expect(candOpenSchwaOrABoundaryAe).toBe(0);
    expect(candBoundaryAe).toBeLessThan(baseBoundaryAe * 0.2);
    expect(baseBoundaryAing).toBeGreaterThan(10);
    expect(candOpenSchwaOrABoundaryAing).toBe(0);
    expect(candOpenSchwaOrABoundaryAable).toBe(0);
    expect(candYing).toBeGreaterThan(20);
    expect(candOtherOpenIng).toBeGreaterThan(5);
    expect(candInternalAe).toBeGreaterThan(5);
    expect(candBoundaryOe).toBeLessThanOrEqual(baseBoundaryOe + 3);
    for (const suffix of ["ed", "er", "est", "s", "ing", "able"]) {
      expect(candNonRedrawnSuffixes.get(suffix)).toBe(baseNonRedrawnSuffixes.get(suffix));
      expect(Math.abs((candSuffixes.get(suffix) ?? 0) - (baseSuffixes.get(suffix) ?? 0))).toBeLessThanOrEqual(2);
    }
  });
});
