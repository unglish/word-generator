import { describe, expect, it } from "vitest";
import { createGenerator, createSeededRng, englishConfig, generateWord } from "../index.js";
import {
  expandClusterConstraintBans,
  type LanguageConfig,
} from "../config/language.js";
import type { Syllable, Word } from "../types.js";
import { ipaToArpabet } from "../phonotactic/ipa-to-arpabet.js";
import { findExample, searchSeeds } from "../test-support/find-example.js";
import { withPhonemeWeights } from "../test-support/phoneme-weights.js";
import { repairClusters } from "./repair.js";
import { syllabify, type SoundSyllable } from "../../evaluation/review/wordlikeness/model.js";
import cmuReference from "../../evaluation/review/wordlikeness/artifacts/reference-v1.json";

// Issue #418: /z.ʃ/, /ʃ.h/ and /k.tʃ/ across a syllable join are rare or
// impossible in English. Spelling dedup then erases a letter that belonged to
// a different sound (`s`+`sh`→`sh`, `sh`+`h`→`sh`, `k`+`ch`→`ch`).

const ILLEGAL_JOINS = new Set(["z|ʃ", "ʃ|h", "k|tʃ"]);

type SoundLike = string | { sound: string };
type Shape = {
  onset: readonly SoundLike[];
  nucleus: readonly SoundLike[];
  coda: readonly SoundLike[];
};

function soundOf(value: SoundLike | undefined): string | undefined {
  if (value === undefined) return undefined;
  return typeof value === "string" ? value : value.sound;
}

/** Each matching coda→onset pair at a syllable boundary. */
function matchingJoins(
  syllables: readonly Shape[],
  pairs: ReadonlySet<string> = ILLEGAL_JOINS,
): string[] {
  const found: string[] = [];
  for (let i = 0; i < syllables.length - 1; i++) {
    const coda = soundOf(syllables[i].coda.at(-1));
    const onset = soundOf(syllables[i + 1].onset[0]);
    if (!coda || !onset) continue;
    const key = `${coda}|${onset}`;
    if (pairs.has(key)) found.push(key);
  }
  return found;
}

/** Exempt the given pairs (the #418 ones by default) even when a broader rule also bans one. */
function withoutIllegalJoinBans(
  config = englishConfig,
  pairs: ReadonlySet<string> = ILLEGAL_JOINS,
): LanguageConfig {
  const exempt = [...pairs].map((pair) => pair.split("|") as [string, string]);
  return {
    ...config,
    clusterConstraint: {
      ...config.clusterConstraint!,
      rules: config.clusterConstraint!.rules!.map((rule) => ({
        ...rule,
        except: [...(rule.except ?? []), ...exempt],
      })),
    },
  };
}

describe("illegal syllable-join clusters (#418)", () => {
  it("expands the three banned pairs into the English cluster set", () => {
    const expanded = new Set(
      expandClusterConstraintBans(englishConfig).map(
        ([coda, onset]) => `${coda}|${onset}`,
      ),
    );
    expect(expanded.has("z|ʃ")).toBe(true);
    expect(expanded.has("ʃ|h")).toBe(true);
    expect(expanded.has("k|tʃ")).toBe(true);
    expect(expandClusterConstraintBans(withoutIllegalJoinBans()).some(
      ([coda, onset]) => ILLEGAL_JOINS.has(`${coda}|${onset}`),
    )).toBe(false);
  });

  it("repairClusters drop-coda clears each banned pair", () => {
    const banned = new Set(ILLEGAL_JOINS);
    const cases: Array<{ coda: string; onset: string }> = [
      { coda: "z", onset: "ʃ" },
      { coda: "ʃ", onset: "h" },
      { coda: "k", onset: "tʃ" },
    ];
    for (const { coda, onset } of cases) {
      const syllables = [
        {
          onset: [{ sound: "b" }],
          nucleus: [{ sound: "æ" }],
          coda: [{ sound: coda }],
        },
        {
          onset: [{ sound: onset }],
          nucleus: [{ sound: "ɪ" }],
          coda: [],
        },
      ] as Word["syllables"];
      repairClusters(syllables, banned, "drop-coda");
      expect(matchingJoins(syllables), `${coda}|${onset}`).toEqual([]);
      expect(syllables[0].coda).toHaveLength(0);
      expect(syllables[1].onset[0].sound).toBe(onset);
    }
  });

  it("finds each illegal join without the ban, and English has none at that seed", () => {
    // Keep /z.ʃ/ reachable in the control so the ban is independently exercised.
    const inventory = withPhonemeWeights({ ...englishConfig, rootEngine: "legacy-weighted" }, (phoneme) =>
      phoneme.sound === "z" ? { ...phoneme, medialCodaMultiplier: 1 } : phoneme,
    );
    const unconstrained = createGenerator(withoutIllegalJoinBans(inventory));
    const constrained = createGenerator(inventory);
    // The first /ʃ.h/ is at seed 43,166, past the 30,000-seed limit from 0, so its search starts at 40,000.
    for (const [pair, firstSeed] of [["z|ʃ", 0], ["ʃ|h", 40_000], ["k|tʃ", 0]] as const) {
      const example = findExample(
        (word) => matchingJoins(word.syllables).includes(pair),
        {
          property: `a syllable join ${pair}`,
          generator: unconstrained,
          options: { morphology: false },
          firstSeed,
          limit: 30_000,
        },
      );
      // Without the ban the final word still carries the pair (no repair).
      expect(matchingJoins(example.word.syllables)).toContain(pair);

      // Same seed may pick a different surviving attempt once drop-coda
      // changes later rejection; the fixed generator must still end clean.
      const fixed = constrained.generateWord(example.options);
      expect(
        matchingJoins(fixed.syllables),
        `${example.word.pronunciation} -> ${fixed.pronunciation}`,
      ).toEqual([]);
      expect(matchingJoins(fixed.lexical!.root)).toEqual([]);
    }
  });

  it("repairClusters drops a proposed illegal join in English output", () => {
    const english = createGenerator(englishConfig);
    const example = findExample(
      (word) => {
        const proposed = word.trace!.stages.find(
          (stage) => stage.name === "generateSyllables",
        );
        return proposed !== undefined && matchingJoins(proposed.after).length > 0;
      },
      {
        property: "a generateSyllables proposal of an illegal join",
        generator: english,
        options: { morphology: false },
        limit: 80_000,
      },
    );
    const proposed = matchingJoins(
      example.word.trace!.stages.find(
        (stage) => stage.name === "generateSyllables",
      )!.after,
    );
    expect(proposed.length).toBeGreaterThan(0);
    const afterRepair = example.word.trace!.stages.find(
      (stage) => stage.name === "repairClusters",
    )!;
    expect(matchingJoins(afterRepair.after)).toEqual([]);
    expect(matchingJoins(example.word.syllables)).toEqual([]);
    expect(
      example.word.trace!.repairs.some(
        (repair) => repair.rule === "repairClusters",
      ),
    ).toBe(true);
  });

  it("removes illegal joins from bare final words over a seeded sample", () => {
    const count = 10_000;
    const sample = (config: LanguageConfig): Word[] => {
      const generator = createGenerator(config);
      const rand = createSeededRng(418);
      return Array.from({ length: count }, () =>
        generator.generateWord({ rand, morphology: false }),
      );
    };
    const countHits = (words: Word[]) =>
      words.filter((word) => matchingJoins(word.syllables).length > 0).length;

    const before = countHits(sample(withoutIllegalJoinBans()));
    const after = countHits(sample(englishConfig));

    // On main these are tens per 100k; 10k bare words should still see some.
    expect(before).toBeGreaterThan(0);
    console.log(`  illegal joins: ${before} -> ${after} of ${count}`);
    expect(after).toBe(0);
  });

  it("clears root-internal illegal joins under lexicon morphology", () => {
    // Affix joins such as -tion/-sion after a /z/-final root can still make
    // surface /z.ʃ/; those are morphology allomorphy, not this root ban.
    const count = 20_000;
    const generator = createGenerator(englishConfig);
    const rand = createSeededRng(418);
    let rootHits = 0;
    for (let i = 0; i < count; i++) {
      const word = generator.generateWord({ rand, morphology: true });
      if (matchingJoins(word.lexical!.root).length > 0) rootHits++;
    }
    expect(rootHits).toBe(0);
  });
});

// Issue #514: a coda letter that pairs with the next onset's `h` reads as one
// digraph (`wosheek` /wɑz.hiːk/, `satheens` /sæt.hiːnz/), and a coda /θ/ or
// /tʃ/ doubles or loses that `h`. English spells these only across a prefix or
// compound join (mishap, hothouse, uphill), so a root may not make them.
const H_DIGRAPH_CODAS = ["s", "z", "ʒ", "t", "p", "g", "k", "θ", "tʃ"] as const;
const H_DIGRAPH_JOINS = new Set(H_DIGRAPH_CODAS.map((coda) => `${coda}|h`));
const ROOT_ENGINES = ["joint-rime-onset", "legacy-weighted"] as const;

describe("coda + /h/ joins that spell a false digraph (#514)", () => {
  it("bans each coda whose spelling pairs with h and leaves the rest open", () => {
    const expanded = new Set(
      expandClusterConstraintBans(englishConfig).map(([coda, onset]) => `${coda}|${onset}`),
    );
    for (const pair of H_DIGRAPH_JOINS) expect(expanded.has(pair), pair).toBe(true);
    for (const coda of ["m", "n", "l", "r", "b", "d", "f", "v", "dʒ"]) {
      expect(expanded.has(`${coda}|h`), `${coda}|h`).toBe(false);
    }
  });

  for (const rootEngine of ROOT_ENGINES) {
    it(`clears each such join from ${rootEngine} roots`, () => {
      // A medial /h/ is rare; weighting it up shortens the legacy engine's
      // search. The joint-rime-onset engine fits its onsets and ignores it.
      const config = withPhonemeWeights({ ...englishConfig, rootEngine }, (phoneme) =>
        phoneme.sound === "h" ? { ...phoneme, midWord: phoneme.midWord * 10 } : phoneme,
      );
      const unconstrained = createGenerator(withoutIllegalJoinBans(config, H_DIGRAPH_JOINS));
      const english = createGenerator(config);
      // /ʒ θ tʃ/ before /h/ take tens of thousands of words to reach, so only
      // the ban test above covers them.
      const reachable = ["s|h", "z|h", "t|h", "p|h", "g|h", "k|h"];
      const witnesses = new Map<string, number>();
      searchSeeds({ property: `a root join of each of ${reachable.join(", ")}`, limit: 60_000 }, (seed) => {
        const word = unconstrained.generateWord({ seed, morphology: false });
        for (const pair of matchingJoins(word.lexical!.root, H_DIGRAPH_JOINS)) {
          if (!witnesses.has(pair)) witnesses.set(pair, seed);
        }
        return reachable.every((pair) => witnesses.has(pair)) ? true : undefined;
      });
      for (const [pair, seed] of witnesses) {
        const fixed = english.generateWord({ seed, morphology: false });
        expect(matchingJoins(fixed.lexical!.root, H_DIGRAPH_JOINS), `${pair} at ${fixed.written.clean}`).toEqual([]);
      }
    });

    it(`still joins a sonorant coda to /h/ in ${rootEngine} roots`, () => {
      const english = createGenerator({ ...englishConfig, rootEngine });
      const { word } = findExample(
        (candidate) => matchingJoins(candidate.lexical!.root, new Set(["n|h"])).length > 0,
        { property: "a root join /n.h/", generator: english, options: { morphology: false }, limit: 10_000 },
      );
      expect(word.written.clean).toContain("nh");
    });
  }

  it("keeps a mis-, dis- or out- prefix before a root /h/", () => {
    const prefixes = new Set(["mis", "dis", "out"]);
    const { word } = findExample(
      (candidate) => prefixes.has(candidate.trace!.morphology?.prefix ?? "")
        && candidate.lexical!.root[0].onset[0]?.sound === "h",
      { property: "mis-, dis- or out- before a root /h/", options: { morphology: true }, limit: 20_000 },
    );
    expect(word.written.clean.startsWith(`${word.trace!.morphology!.prefix}h`)).toBe(true);
  });
});

const cmuOnsets = new Set(cmuReference.model.initial_onsets);

function parseReferenceSyllables(syllables: readonly Syllable[]): SoundSyllable[] {
  const tokens = syllables.flatMap(({ onset, nucleus, coda }) => [
    ...onset.map((phoneme) => ipaToArpabet(phoneme.sound)!),
    ...nucleus.map((phoneme) => `${ipaToArpabet(phoneme.sound)}0`),
    ...coda.map((phoneme) => ipaToArpabet(phoneme.sound)!),
  ]);
  return syllabify(tokens, cmuOnsets);
}

function hasCodaBeforeOnset(syllables: readonly SoundSyllable[], sound: string): boolean {
  return syllables.some((syllable, index) =>
    syllable.coda.at(-1) === sound && Boolean(syllables[index + 1]?.onset.length),
  );
}

// Rates per included entry in the audited Phase 2 root population, using the
// wordlikeness model's maximal-onset parser. Root lengths 5 and up are pooled.
const rootSibilantJunctionRates = [
  { S: 0, Z: 0 },
  { S: 73 / 15644, Z: 29 / 15644 },
  { S: 55 / 9152, Z: 14 / 9152 },
  { S: 24 / 4450, Z: 8 / 4450 },
  { S: 6 / 1802, Z: 1 / 1802 },
] as const;

describe("root boundary voicing restrictions (#485, #496)", () => {
  const licensedJunctions = new Set(["n|z", "l|v", "g|z", "s|t", "s|k"]);
  const banned = new Set([
    "p|z", "t|z", "k|v", "t|v", "p|dʒ", "θ|d", "m|dʒ",
    "z|p", "z|t", "z|k",
    ...expandClusterConstraintBans(englishConfig).map(([coda, onset]) => `${coda}|${onset}`),
  ]);

  it("keeps the split /s.p/ junction available in the legacy engine", () => {
    const legacy = createGenerator({ ...englishConfig, rootEngine: "legacy-weighted" });
    const rand = createSeededRng(20261121);
    const sp = new Set(["s|p"]);
    let witness = false;
    for (let draw = 0; draw < 20_000 && !witness; draw++) {
      const word = legacy.generateWord({ rand });
      witness = matchingJoins(word.lexical!.root, sp).length > 0;
    }
    expect(witness).toBe(true);
  });

  it("clears banned root junctions and retains English exceptions", () => {
    const count = 20_000;
    const rand = createSeededRng(20261121);
    const reached = new Set<string>();
    let medialSp = false;
    const sibilants = ["S", "Z"] as const;
    const actual = { S: 0, Z: 0 };
    const expected = { S: 0, Z: 0 };
    let attempts = 0;

    for (let i = 0; i < count; i++) {
      const word = generateWord({ rand, trace: true });
      const root = word.lexical!.root;
      expect(matchingJoins(root, banned), word.written.clean).toEqual([]);
      for (const { coda } of root) {
        for (let j = 1; j < coda.length; j++) {
          expect(coda[j].sound, word.written.clean).not.toBe(coda[j - 1].sound);
        }
      }
      for (const pair of matchingJoins(root, licensedJunctions)) reached.add(pair);
      // The reference parses medial /sp/ as a single onset.
      if (!medialSp) {
        const first = word.lexical!.rootSyllableStart;
        const surfaceRoot = word.syllables.slice(first, first + root.length);
        medialSp = surfaceRoot.some((syllable, i) => i > 0 && (
          (syllable.onset[0]?.sound === "s" && syllable.onset[1]?.sound === "p") ||
          (surfaceRoot[i - 1].coda.at(-1)?.sound === "s" && syllable.onset[0]?.sound === "p")
        ));
      }
      const parsed = parseReferenceSyllables(root);
      const rates = rootSibilantJunctionRates[Math.min(parsed.length, rootSibilantJunctionRates.length) - 1];
      for (const sound of sibilants) {
        actual[sound] += Number(hasCodaBeforeOnset(parsed, sound));
        expected[sound] += rates[sound];
      }
      attempts += word.trace!.selection!.attemptsExecuted;
    }

    expect(banned.has("s|p")).toBe(false);
    expect(medialSp).toBe(true);
    expect(reached).toEqual(licensedJunctions);
    expect(attempts / count).toBeLessThan(3);
    for (const sound of sibilants) {
      const ratio = actual[sound] / expected[sound];
      expect(ratio, `/${sound.toLowerCase()}/ to root reference ratio`).toBeGreaterThanOrEqual(0.5);
      expect(ratio, `/${sound.toLowerCase()}/ to root reference ratio`).toBeLessThanOrEqual(2);
    }
  });
});

// Audited CMU root ledger, counting one hit per entry for each single-phone
// coda → single-phone onset join. Root lengths of five and up are pooled.
const rootStopJunctionReference: readonly {
  words: number;
  hits: Readonly<Record<string, number>>;
}[] = [
  { words: 11622, hits: {} },
  { words: 15644, hits: { "M|T": 4, "T|P": 9, "D|G": 3, "M|D": 3, "N|P": 15,
    "T|K": 14, "N|K": 32, "N|G": 9, "NG|K": 97, "NG|G": 101 } },
  { words: 9152, hits: { "M|T": 4, "T|P": 3, "M|D": 1, "N|P": 9,
    "T|K": 4, "N|K": 36, "N|G": 6, "NG|K": 31, "NG|G": 42 } },
  { words: 4450, hits: { "N|P": 3, "N|K": 39, "N|G": 1, "NG|K": 13, "NG|G": 9 } },
  { words: 1802, hits: { "N|P": 1, "N|K": 17, "N|G": 2, "NG|K": 7 } },
];

/**
 * Accepted count range for a join that English would produce `expected`
 * times. A count fails only when it lies more than three Poisson standard
 * deviations outside half to double the English rate. The slack therefore
 * grows with the count, unlike a fixed one. Pairs that English produces fewer
 * than about 18 times have no effective floor at this sample size.
 */
function englishRateCountRange(expected: number): { min: number; max: number } {
  const low = expected / 2;
  const high = expected * 2;
  return { min: low - 3 * Math.sqrt(low), max: high + 3 * Math.sqrt(high) };
}

it("samples root stop junctions near the audited English rates (#499, #540)", () => {
  const pairs = new Set(Object.keys(rootStopJunctionReference[1].hits));
  const observed = new Map<string, number>();
  const lengths = rootStopJunctionReference.map(() => 0);
  const rand = createSeededRng(20261123);

  for (let i = 0; i < 40_000; i++) {
    const { lexical } = generateWord({ rand, trace: true });
    const parsed = parseReferenceSyllables(lexical!.root);
    lengths[Math.min(parsed.length, lengths.length) - 1]++;

    const joins = new Set<string>();
    for (let j = 1; j < parsed.length; j++) {
      const { coda } = parsed[j - 1];
      const { onset } = parsed[j];
      if (coda.length === 1 && onset.length === 1) joins.add(`${coda[0]}|${onset[0]}`);
    }
    for (const pair of joins) {
      if (pairs.has(pair)) observed.set(pair, (observed.get(pair) ?? 0) + 1);
    }
  }

  for (const pair of pairs) {
    const expected = rootStopJunctionReference.reduce((sum, { words, hits }, index) =>
      sum + lengths[index] * (hits[pair] ?? 0) / words, 0);
    // NG|G runs at about 55% of English and NG|K at about 66% (#558). Both
    // stay at least 3.5 sd above the floor across seeds.
    const count = observed.get(pair) ?? 0;
    const { min, max } = englishRateCountRange(expected);
    const label = `${pair}, expected about ${expected.toFixed(1)}`;
    expect.soft(count, label).toBeGreaterThanOrEqual(min);
    expect.soft(count, label).toBeLessThanOrEqual(max);
  }
});

it("keeps /n.k/ across the un- prefix boundary (#540)", () => {
  const pair = new Set(["n|k"]);
  const control = createGenerator({
    ...englishConfig,
    clusterWeights: { ...englishConfig.clusterWeights, boundary: undefined },
  });
  const { word, options } = findExample(candidate =>
    candidate.trace?.morphology?.prefix === "un" && matchingJoins(candidate.syllables, pair).length > 0,
  {
    property: "a monosyllabic root starting with /k/ after un-",
    generator: control,
    options: { syllableCount: 1 },
    limit: 5_000,
  });

  const actual = generateWord(options);
  expect(actual.written).toEqual(word.written);
  expect(actual.pronunciation).toBe(word.pronunciation);
  expect(matchingJoins(actual.syllables, pair)).toEqual(["n|k"]);
});
