import { describe, expect, it } from "vitest";
import type { OpenFinalNucleusReplacement } from "../../config/language.js";
import { createGenerator, englishConfig, generateWord, type LanguageConfig } from "../../index.js";
import { findExample, searchSeeds } from "../../test-support/find-example.js";
import { expectSameWordsAndDraws } from "../../test-support/expect-same-draws.js";
import type { Word } from "../../types.js";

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

/** Words in only these suffixes, with and without the repair. Few default words join an open /ə/ to any one suffix. */
function onlySuffixes(...written: string[]) {
  const only = ({ morphology }: LanguageConfig) => withoutSuffixChoice({
    ...englishConfig,
    morphology: {
      ...morphology!,
      suffixes: morphology!.suffixes.filter((suffix) => written.includes(suffix.written)),
      templateWeights: { bare: 0, prefixed: 0, suffixed: 1, both: 0 },
    },
  });
  return { repairing: only(englishConfig), unrepaired: only(controlConfig) };
}

describe("open root-final vowels before e-initial suffixes (boundary ae)", () => {
  it.each([
    { suffix: "ed", target: "ɚ", ending: /ɚd$/ },
    { suffix: "ed", target: "i:", ending: /i:d$/ },
    { suffix: "er", target: "i:", ending: /i:\.ɚ$/ },
    { suffix: "est", target: "i:", ending: /i:\.[ɪə]st$/ },
    { suffix: "ery", target: "i:", ending: /i:\.ɚ\.i:$/ },
    { suffix: "ing", target: "ɚ", ending: /ɚ\.ɪŋ$/ },
    { suffix: "ing", target: "i:", ending: /i:\.ɪŋ$/ },
    { suffix: "able", target: "ɚ", ending: /ɚ\.ə\.bəl$/ },
    { suffix: "able", target: "i:", ending: /i:\.ə\.bəl$/ },
  ] as const)(
    "replaces open final /ə/ spelled a before -$suffix with /$target/ with consistent trace and evidence",
    ({ suffix, target, ending }) => {
      const { repairing, unrepaired } = onlySuffixes(suffix);
      const { seed, word } = searchSeeds(
        { property: `an open /ə/ root final spelled a and repaired to /${target}/ before -${suffix}`, limit: 1_000 },
        (seed) => {
          const candidate = repairing.generateWord({ seed, trace: true });
          const repaired = candidate.trace!.repairs
            .some((r) => r.rule === "repairAffixBoundaryNucleus" && r.before === "ə" && r.after === target);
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
    const eSuffixes = englishConfig.morphology!.suffixes.filter((suffix) => ["ed", "er", "est", "ery"].includes(suffix.written));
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
        // About one word in 5,000 has both, so start just before one.
        limit: 2_500,
        firstSeed: 11_300,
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
    for (let seed = 621100000; seed < 621100100; seed++) {
      expectSameWordsAndDraws(
        () => generateWord({ seed, morphology: false, trace: true }),
        () => control.generateWord({ seed, morphology: false, trace: true }),
        `morphology-off seed ${seed}`,
      );
    }
  });

  it("preserves bare -a roots and -as plurals", () => {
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
  });

  it("respects onset-rime bans and secondary-stress bans when replacing open finals", () => {
    const { repairing, unrepaired } = onlySuffixes("ed", "er", "est");
    // An /r/ onset bans /ɚ/.
    const rCase = findExample(
      (word) => {
        const final = word.lexical!.root.at(-1)!;
        return final.coda.length === 0 && !final.stress && final.nucleus[0].sound === "ə" && final.onset.at(-1)?.sound === "r";
      },
      { property: "a baseline /r/-onset open /ə/ root final before an e-suffix", limit: 2_000, generator: unrepaired },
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

    // secondaryStressBan excludes /ɚ/.
    const aCase = findExample(
      (word) => {
        const final = word.lexical!.root.at(-1)!;
        return final.coda.length === 0 && final.stress === "ˌ" && final.nucleus[0].sound === "ɑ";
      },
      { property: "a baseline secondary-stressed open /ɑ/ root final before an e-suffix", limit: 8_000, firstSeed: 2_500, generator: unrepaired },
    );
    const secondaryA = repairing.generateWord({ seed: aCase.seed, trace: true });
    const secRepair = secondaryA.trace!.repairs.find((r) => r.rule === "repairAffixBoundaryNucleus");
    // Four of the five replacements are left: only /ɚ/ is banned.
    expect(secRepair).toMatchObject({ before: "ɑ", nucleusReplacement: { eligibleCandidateEntries: 4 } });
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
      Array.from({ length: 400 }, (_, seed) => generateWord({ seed, trace: true }).trace!);
    const closed = traces(closing);
    expect(closed.filter(({ repairs }) => repairs.some(({ after }) => after === "ə r")).length).toBeGreaterThan(5);
    expect(closed.map(({ attempts }) => attempts)).toEqual(traces(onlyIng(["i:", 1])).map(({ attempts }) => attempts));
  });

  it("leaves no open /ə/ or /ɑ/ spelled a before a suffix, and changes no other word", () => {
    const suffixes = ["ed", "er", "est", "ing", "able"];
    const { repairing, unrepaired } = onlySuffixes(...suffixes);
    const suffixOf = (word: Word) => word.trace!.morphology!.suffix!;
    const joinsA = (word: Word) => {
      const { coda, nucleus } = word.lexical!.root.at(-1)!;
      const root = word.trace!.morphology!.realization!.emittedParts.find((part) => part.role === "root")!.text;
      return root.endsWith("a") && !coda.length && ["ə", "ɑ"].includes(nucleus[0].sound);
    };
    const joined = new Set<string>();
    for (let seed = 0; seed < 1_500; seed++) {
      const before = unrepaired.generateWord({ seed, trace: true });
      const after = repairing.generateWord({ seed, trace: true });
      if (joinsA(before)) joined.add(suffixOf(before));
      expect(joinsA(after), after.written.clean).toBe(false);
      expect(suffixOf(after), `seed ${seed}`).toBe(suffixOf(before));
      if (!after.trace!.repairs.some(({ rule }) => rule === "repairAffixBoundaryNucleus")) {
        expect(after.written, `seed ${seed}`).toEqual(before.written);
      }
    }
    expect(joined).toEqual(new Set(suffixes));
  });
});
