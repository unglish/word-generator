import { describe, expect, it } from "vitest";
import { britishEnglishConfig } from "../../config/british-english.js";
import { createGenerator, englishConfig, type LanguageConfig } from "../../index.js";
import { findExample, searchSeeds } from "../../test-support/find-example.js";
import type { Word } from "../../types.js";

/**
 * A root that ends in a weak "uh" or an open "ah" swaps it before -ed, -er, -est, -ery, -ing and -able, or
 * it would be spelled *sofaed*. `affix-rules.test.ts` tests the rule itself, and this what English makes of it.
 */

/** Words in only these suffixes, with and without the swap. Few default words join an open "uh" to any one suffix (#658). */
function onlySuffixes(config: LanguageConfig, ...written: string[]) {
  const suffixes = config.morphology?.suffixes.filter((suffix) => written.includes(suffix.written)) ?? [];
  const only = (own: typeof suffixes): LanguageConfig =>
    ({ ...config, morphology: { prefixes: [], suffixes: own, templateWeights: { bare: 0, prefixed: 0, suffixed: 1, both: 0 } } });
  return {
    repairing: createGenerator(only(suffixes)),
    unrepaired: createGenerator(only(suffixes.map((suffix) => ({ ...suffix, openFinalNucleusReplacements: undefined })))),
  };
}

const repairsOf = ({ trace }: Word) => trace?.repairs.filter(({ rule }) => rule === "repairAffixBoundaryNucleus") ?? [];
const textOf = ({ trace }: Word, part: "root" | "suffix") => trace?.morphology?.parts?.find(({ role }) => role === part)?.text;
const endsOpen = ({ lexical }: Word, ...sounds: string[]) =>
  lexical?.root.slice(-1).some(({ nucleus, coda }) => !coda.length && sounds.includes(nucleus[0].sound)) ?? false;

it.each([
  ["ed", "ɚ", /ɚd$/], ["ed", "i:", /i:d$/], ["er", "i:", /i:\.ɚ$/], ["est", "i:", /i:\.[ɪə]st$/], ["ery", "i:", /i:\.ɚ\.i:$/],
  ["ing", "ɚ", /ɚ\.ɪŋ$/], ["ing", "i:", /i:\.ɪŋ$/], ["able", "ɚ", /ɚ\.ə\.bəl$/], ["able", "i:", /i:\.ə\.bəl$/],
] as const)("before -%s, a weak \"uh\" spelled a can become /%s/", (suffix, target, ending) => {
  const { repairing, unrepaired } = onlySuffixes(englishConfig, suffix);
  const { seed, word } = searchSeeds({ property: `an open /ə/ spelled a and changed to /${target}/ before -${suffix}`, limit: 1_000 }, (seed) => {
    const word = repairing.generateWord({ seed, trace: true });
    const changed = repairsOf(word).some(({ before, after }) => before === "ə" && after === target);
    return changed && unrepaired.generateWord({ seed }).written.clean.endsWith(`a${suffix}`) ? { seed, word } : undefined;
  });
  expect(word.written.clean.endsWith(`a${suffix}`)).toBe(false);
  expect(word.pronunciation).toMatch(ending);
  expect(endsOpen(word, target)).toBe(true);
  expect(textOf(word, "suffix")).toBe(suffix);
  expect({ ...word, trace: undefined }).toEqual(repairing.generateWord({ seed }));
});

it("leaves no open \"uh\" or \"ah\" spelled a before a suffix, and changes no other word", () => {
  const suffixes = ["ed", "er", "est", "ing", "able"];
  const { repairing, unrepaired } = onlySuffixes(englishConfig, ...suffixes);
  const joinsA = (word: Word) => textOf(word, "root")?.endsWith("a") && endsOpen(word, "ə", "ɑ");
  const joined = new Set<string | undefined>();
  for (let seed = 0; seed < 1_500; seed++) {
    const before = unrepaired.generateWord({ seed, trace: true });
    const after = repairing.generateWord({ seed, trace: true });
    if (joinsA(before)) joined.add(before.trace?.morphology?.suffix);
    expect(joinsA(after), after.written.clean).toBe(false);
    expect(after.trace?.morphology?.suffix, `seed ${seed}`).toBe(before.trace?.morphology?.suffix);
    if (!repairsOf(after).length) expect(after.written, `seed ${seed}`).toEqual(before.written);
  }
  expect(joined).toEqual(new Set(suffixes));
});

it("leaves the a of bare roots and plurals", () => {
  for (const suffix of [undefined, "s"]) {
    const spelling = `a${suffix ?? ""}`;
    const { word } = findExample((candidate) =>
      candidate.trace?.morphology?.suffix === suffix && candidate.written.clean.endsWith(spelling) && endsOpen(candidate, "ə"),
    { property: `an open /ə/ spelled ${spelling}`, limit: 2_000, firstSeed: 621_100_000 });
    expect(repairsOf(word)).toEqual([]);
  }
});

it("swaps the vowel for the suffix that the root gets in the end", () => {
  const { repairing } = onlySuffixes(englishConfig, "al", "ed");
  const { word } = findExample((candidate) =>
    candidate.trace?.morphology?.hostRedraws?.[0]?.planned === "al" && repairsOf(candidate).some(({ before }) => before === "ə"),
  { generator: repairing, property: "-al changed to -ed on an open /ə/ root", limit: 3_000, firstSeed: 462_200_000 });
  expect(word.trace?.morphology).toMatchObject({ hostRedraws: [{ planned: "al", selected: "ed", compatibleCount: 1 }], suffix: "ed" });
  expect(endsOpen(word, "ə")).toBe(false);
  expect(word.written.clean).not.toMatch(/aed$/);
});

it("swaps it after the root's own onset change", () => {
  const { clusterLimits } = englishConfig.phonology;
  const { codaLength } = englishConfig.root.generationWeights;
  const { repairing } = onlySuffixes({
    ...englishConfig,
    phonology: { ...englishConfig.phonology, clusterLimits: { ...clusterLimits, attestedCodas: [["ŋ", "k"]] } },
    root: { ...englishConfig.root, generationWeights: { ...englishConfig.root.generationWeights, codaLength: { ...codaLength, zeroWeightMidWord: 6000 } } },
  }, "ed", "er", "est", "ery");
  const { word } = findExample(({ lexical, trace }) => {
    const rules = trace?.repairs.filter(({ detail }) => detail.endsWith(`root syllable ${(lexical?.root.length ?? 0) - 1}`)).map(({ rule }) => rule);
    return rules?.join() === "alternateMedialOnset,repairAffixBoundaryNucleus";
  }, {
    // Only one word in 10,000 has both, so start just before one.
    generator: repairing, property: "an onset change and a vowel swap in one root-final syllable", limit: 2_500, firstSeed: 11_300,
  });
  expect(word.lexical?.root.at(-1)?.onset).toMatchObject([{ sound: "t" }]);
  expect(endsOpen(word, "ə")).toBe(false);
  expect(word.pronunciation).toMatch(/ŋk\.t/);
});

describe("in British English", () => {
  it.each([
    ["weak", "ə", "ə r", 0],
    ["stressed", "ɑ", "ɜ r", 5_600], // rare, so the search starts just before the first one
  ])("before -ing it can become a %s \"er\", which has an r", (_stress, before, after, firstSeed) => {
    const { word } = findExample((candidate) => repairsOf(candidate).some((repair) => repair.before === before && repair.after === after),
      { property: `a final /${before}/ that became /${after}/`, firstSeed, limit: 20_000, generator: onlySuffixes(britishEnglishConfig, "ing").repairing });
    expect(word.written.clean).toMatch(/r+ing$/);
    expect(word.pronunciation).toMatch(/r\.?ɪŋ$/);
  });
});
