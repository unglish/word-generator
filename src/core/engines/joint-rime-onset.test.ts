/** Roots drawn from a dictionary's counts: the rules of the variety, and the endings that fit their length. */
import { describe, expect, it } from "vitest";
import type { FittedRootConfig, PhonologyConfig, RootRules } from "../../config/language.js";
import { createGenerator, englishConfig, type WordGenerator } from "../../index.js";
import { findExample, searchSeeds } from "../../test-support/find-example.js";
import type { SyllableSnapshot } from "../trace.js";
import type { FittedEngineTables } from "./fitted-data.js";

const { root, phonology } = englishConfig;
const tables = root.fittedRoots;
const { codaLength } = root.generationWeights;

interface Changes {
  readonly root?: Partial<RootRules & FittedRootConfig>;
  readonly phonology?: Partial<PhonologyConfig>;
  /** The only root size, as syllables and sounds. */
  readonly size?: readonly [syllables: number, sounds: number];
}
const withChanges = ({ root: rootChanges, phonology: phonologyChanges, size }: Changes): WordGenerator => createGenerator({
  ...englishConfig, root: { ...root, ...rootChanges }, phonology: { ...phonology, ...phonologyChanges },
  ...(size && { rootLengths: { [size[1]]: { [size[0]]: 1 } } }),
});

/** The root's syllables as they were first drawn, before any repair. */
const drawnRoot = ({ generateWord }: WordGenerator, seed: number): readonly SyllableSnapshot[] =>
  generateWord({ seed, morphology: false, trace: true }).trace?.stages.find(({ name }) => name === "engineDraws")?.after ?? [];
const drawnRoots = (generator: WordGenerator, count: number) => Array.from({ length: count }, (_, seed) => drawnRoot(generator, seed));

const withoutNCodas = phonology.phonemes.map((phoneme) => phoneme.sound === "n" ? { ...phoneme, coda: 0 } : phoneme);

describe("the variety's rules", () => {
  it("keep out a coda sound, unlisted onset clusters and unlisted codas inside a root", () => {
    // Without them, about 28 words in 100 have an /n/ coda and as many have another onset cluster.
    const generator = withChanges({ phonology: {
      phonemes: withoutNCodas, clusterLimits: { ...phonology.clusterLimits, attestedOnsets: [["s", "t"]], attestedCodas: [["k", "s"]] },
    } });
    const roots = drawnRoots(generator, 300);
    const clusters = (sounds: readonly string[][]) => new Set(sounds.filter(({ length }) => length > 1).map((cluster) => cluster.join(" ")));
    const onsets = roots.flatMap((syllables) => syllables.map(({ onset }) => onset));
    expect(roots.flatMap((syllables) => syllables.flatMap(({ coda }) => coda))).not.toContain("n");
    expect(clusters(onsets)).toEqual(new Set(["s t"]));
    expect(clusters(roots.flatMap((syllables) => syllables.slice(0, -1).map(({ coda }) => coda)))).toEqual(new Set(["k s"]));
    // The list says nothing about single sounds.
    expect(onsets).toContainEqual(["d"]);
  });

  it("choose among the codas that end dictionary roots", () => {
    const finalCodas = (...bans: readonly string[][]) => new Set(drawnRoots(withChanges({
      size: [1, 3], phonology: { bannedWordFinalCodas: [...phonology.bannedWordFinalCodas ?? [], ...bans] },
      root: { finalCodaCounts: { "n,t": 100, "t,s": 100, "g,z": 100, "k,t": 1 }, finalCodaLengths: { 1: { 3: [[2, 1]] } }, initialOnsetLengths: {} },
    }), 200).map(([{ coda }]) => coda.join(" ")));
    // English roots never end in /gz/, whatever the counts say.
    expect(finalCodas()).toEqual(new Set(["n t", "t s", "k t"]));
    // A ban on /s/ covers every coda that ends in it.
    expect(finalCodas(["n", "t"], ["s"])).toEqual(new Set(["k t"]));
  });

  it("allow a shorter coda when every one of the planned length is out", () => {
    const generator = withChanges({
      size: [1, 3], phonology: { phonemes: withoutNCodas },
      root: { finalCodaCounts: { "n,t": 100, m: 1 }, finalCodaLengths: { 1: { 3: [[2, 1]] } } },
    });
    expect(new Set(drawnRoots(generator, 20).map(([{ coda }]) => coda.join(" ")))).toEqual(new Set(["m"]));
  });

  it("say nothing about the consonants a suffix adds", () => {
    expect(phonology.bannedWordFinalCodas).toContainEqual(["g", "z"]);
    const { word } = findExample(({ trace, lexical }) => trace?.morphology?.template === "suffixed" && trace.morphology.suffix === "s"
      && lexical?.root.at(-1)?.coda.map(({ sound }) => sound).join(" ") === "g", { property: "a plural of a root in /g/", limit: 2_000 });
    expect(word.pronunciation).toMatch(/gz$/);
  });
});

it("rarely draws a second /l/ in a syllable", () => {
  const weighted = withChanges({});
  const free = withChanges({ root: { rootRepetition: undefined } });
  const property = "an /l/ coda after an /l/ onset whose weighted draw keeps the onset and vowel";
  const coda = searchSeeds({ property, limit: 3_000 }, (seed) => {
    const [[before], [after]] = [drawnRoot(free, seed), drawnRoot(weighted, seed)];
    const sameStart = `${before.onset}/${before.nucleus}` === `${after.onset}/${after.nucleus}`;
    return before.onset.at(-1) === "l" && before.coda[0] === "l" && sameStart ? after.coda : undefined;
  });
  expect(coda[0]).not.toBe("l");
});

/** Roots of this many syllables with one consonant before each vowel, and one after the last or after every one. */
function shapedRoots(syllables: number, codas: "last" | "every", fittedRoots: FittedEngineTables, count: number, rules: Partial<RootRules> = {}) {
  const sounds = codas === "last" ? 2 * syllables + 1 : 3 * syllables;
  const one = [[1, 1]] as const;
  return drawnRoots(withChanges({ size: [syllables, sounds], root: {
    fittedRoots, initialOnsetLengths: {}, finalCodaLengths: { [syllables]: { [sounds]: one } },
    generationWeights: {
      onsetLength: { monosyllabic: one, followingNucleus: one, default: one },
      codaLength: { ...codaLength, polysyllabicNonzero: codas === "last" ? [] : one, zeroWeightMidWord: codas === "last" ? 1 : 0 },
    }, ...rules,
  } }), count).map((root) => root.map(({ onset, nucleus, coda }) => [onset, nucleus, coda].map((part) => part.join(" ")).join("/")));
}
const shareEndingIn = (roots: readonly (readonly string[])[], ending: string) => roots.filter((root) => root.at(-1)?.endsWith(ending)).length / roots.length;

describe("last rimes by root length", () => {
  // Without whole endings, which replace the last rime of most longer roots.
  const withRimes = (rimeOf: (length: string) => Readonly<Record<string, number>>): FittedEngineTables => {
    const counts = (length: string) => ({ P: rimeOf(length), S: rimeOf(length), U: rimeOf(length) });
    return { ...tables, rootEndings: {}, finalRimesByLength: { 2: counts("2"), 3: counts("3"), "4+": counts("4+") } };
  };
  const pooled = withRimes(() => ({}));
  const planted = withRimes((length) => ({ [{ 2: "ɪ k", 3: "ɪ s" }[length] ?? "ɪ t"]: 1e7 }));

  it.each([[2, "/ɪ/k"], [3, "/ɪ/s"], [4, "/ɪ/t"], [5, "/ɪ/t"]] as const)("end a root of %i syllables with its own length's rime", (syllables, rime) => {
    expect(shareEndingIn(shapedRoots(syllables, "every", pooled, 300), rime)).toBeLessThan(0.25);
    expect(shareEndingIn(shapedRoots(syllables, "every", planted, 300), rime)).toBeGreaterThan(0.7);
  });

  it("leave one-syllable roots alone", () => {
    expect(shapedRoots(1, "every", planted, 300)).toEqual(shapedRoots(1, "every", pooled, 300));
  });
});

describe("whole endings of long roots", () => {
  const without: FittedEngineTables = { ...tables, rootEndings: {} };
  /** Every context that has endings, holding one so heavily that an unseen one is never drawn. */
  const planted = (ending: string): FittedEngineTables =>
    ({ ...tables, rootEndings: Object.fromEntries(Object.keys(tables.rootEndings).map((key) => [key, { [ending]: 1e7 }])) });

  it("have clusters of the lengths they are filed under", () => {
    const size = (cluster: string) => cluster.split(" ").filter(Boolean).length;
    const filed = Object.entries(tables.rootEndings).flatMap(([key, endings]) => Object.keys(endings).map((ending) => ({ key, ending })));
    expect(filed.length).toBeGreaterThan(0);
    expect(filed.filter(({ key, ending }) => {
      const [, coda, onset, , lastCoda] = ending.split("/");
      return !key.endsWith(`|${[coda, onset, lastCoda].map(size).join("|")}`);
    })).toEqual([]);
  });

  it.each([3, 4, 5])("end a root of %i syllables", (syllables) => {
    expect(shareEndingIn(shapedRoots(syllables, "last", without, 200), "ʃ/ə/n")).toBeLessThan(0.2);
    expect(shareEndingIn(shapedRoots(syllables, "last", planted("eɪ//ʃ/ə/n"), 200), "ʃ/ə/n")).toBeGreaterThan(0.6);
  });

  it.each([1, 2])("leave roots of %i syllables alone", (syllables) => {
    expect(shapedRoots(syllables, "last", planted("eɪ//ʃ/ə/n"), 200)).toEqual(shapedRoots(syllables, "last", without, 200));
  });

  it("are drawn sound by sound when the language lacks one of their sounds", () => {
    const roots = shapedRoots(3, "last", planted("eɪ//ʘ/ə/n"), 200);
    expect(roots.filter((root) => root.length !== 3 || root.some((syllable) => !syllable.split("/")[1]))).toEqual([]);
    expect(roots.flat().join(" ")).not.toContain("ʘ");
  });

  it("are left out when the repetition policy would hold one of their sounds back", () => {
    const rootRepetition = { tripleNucleusMultiplier: 1, matchingCodaMultiplier: 0, matchingCodaOverrides: {}, preserveCodaInitials: [] };
    expect(shareEndingIn(shapedRoots(3, "last", planted("eɪ//n/ɪ/n"), 200), "n/ɪ/n")).toBe(0);
    expect(shareEndingIn(shapedRoots(3, "last", planted("eɪ//n/ɪ/n"), 200, { rootRepetition }), "n/ɪ/n")).toBe(0);
    expect(shareEndingIn(shapedRoots(3, "last", planted("eɪ//n/ɪ/n"), 200, { rootRepetition: undefined }), "n/ɪ/n")).toBeGreaterThan(0.6);
  });

  it("are in the trace as they were drawn", () => {
    const { generateWord } = withChanges({});
    const endings = Array.from({ length: 200 }, (_, seed) => generateWord({ seed, trace: true, syllableCount: 4, morphology: false }).trace)
      .flatMap((trace) => trace?.structural.flatMap((event) => event.event === "rootEnding"
        ? [{ ending: event.ending, drawn: trace.stages.find(({ name }) => name === "engineDraws")?.after.slice(event.syllableIndex) ?? [] }] : []) ?? []);
    expect(endings.length).toBeGreaterThan(50);
    for (const { ending, drawn: [before, last] } of endings) {
      expect(ending).toBe([before.nucleus, before.coda, last.onset, last.nucleus, last.coda].map((part) => part.join(" ")).join("/"));
    }
  });
});
