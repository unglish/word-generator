import { describe, it, expect } from "vitest";
import {
  createGenerator,
  generateWord,
  generateWords,
} from "./generate";
import { buildEnglishCluster as buildCluster } from "../test-support/english-legacy-selection";
import { ClusterContext, Word } from "../types";
import type { LanguageConfig } from "../config/language";
import { englishConfig } from "../config/english";
import { createDefaultRng } from "../utils/random";
import { findExample } from "../test-support/find-example";
import type { WordTrace } from "./trace";

const maxFinalConsonantLetters =
  englishConfig.writtenFormConstraints!.maxFinalConsonantLetters!;

function endsInConsonantLetters(spelling: string, count: number): boolean {
  return new RegExp(`(^|[aeiouy])[^aeiouy]{${count}}$`).test(spelling);
}

/** Lets the post-morphology consonant cap delete letters; preserve-phones retains over-budget spellings instead. */
function withDeletionRepairs(config: LanguageConfig): LanguageConfig {
  return {
    ...config,
    writtenFormConstraints: {
      ...config.writtenFormConstraints,
      policy: undefined,
    },
  };
}

/** Stages that see the affixed word; every other stage describes the root alone. */
const WORD_STAGES = new Set([
  "assembleMorphology",
  "repairFinalStressedNuclei",
  "generatePronunciation",
]);
const rootStages = (trace: WordTrace) =>
  trace.stages.filter((stage) => !WORD_STAGES.has(stage.name));

describe("Word Generator", () => {
  it("generates word with specified syllable count", () => {
    const word = generateWord({ syllableCount: 3, morphology: false });
    expect(word.syllables.length).toBe(3);
  });

  it("treats requested counts as root counts across the default morphology mix", () => {
    let shortAffixed = 0;
    let longAffixed = 0;
    for (let syllableCount = 1; syllableCount <= 7; syllableCount++) {
      for (let seed = 0; seed < 20; seed++) {
        const word = generateWord({ seed, syllableCount, trace: true });
        const trace = word.trace!;
        expect(trace.syllableCount).toBe(syllableCount);
        expect(trace.syllablePlans).toHaveLength(syllableCount);
        expect(word.lexical!.root).toHaveLength(syllableCount);
        for (const stage of rootStages(trace))
          expect(stage.after).toHaveLength(syllableCount);
        const realized = trace.morphology?.realization;
        const added =
          (realized?.prefix?.resolved.syllableCount ?? 0) +
          (realized?.suffix?.resolved.syllableCount ?? 0);
        expect(word.syllables).toHaveLength(syllableCount + added);
        if (trace.summary.morphologyApplied && syllableCount === 1) shortAffixed++;
        if (trace.summary.morphologyApplied && syllableCount === 7) longAffixed++;
      }
    }
    expect(shortAffixed).toBeGreaterThan(longAffixed);
  });

  it("selects the same root regardless of affix phone, syllable, and letter costs", () => {
    const short: import("../config/language.js").Affix = {
      type: "suffix",
      written: "s",
      phonemes: ["z"],
      syllables: [],
      syllableCount: 0,
      stressEffect: "none",
      frequency: 1,
    };
    // Both suffixes start with a consonant letter: the root's last grapheme
    // may see the suffix's first letter (no "ea" before a vowel letter, #381).
    // That is spelling context at the edge, not an affix cost.
    const long: import("../config/language.js").Affix = {
      ...short,
      written: "nanananananana",
      phonemes: ["ɑ", "n", "ɑ", "n", "ɑ", "n"],
      syllables: Array.from({ length: 3 }, () => ({
        onset: [],
        nucleus: ["ɑ"],
        coda: ["n"],
      })),
      syllableCount: 3,
    };
    const make = (suffix: import("../config/language.js").Affix) =>
      createGenerator({
        ...englishConfig,
        morphology: {
          ...englishConfig.morphology!,
          prefixes: [],
          suffixes: [suffix],
          templateWeights: { bare: 0, suffixed: 1, prefixed: 0, both: 0 },
        },
      });
    const shortGenerator = make(short);
    const longGenerator = make(long);
    for (let seed = 0; seed < 64; seed++) {
      const a = shortGenerator.generateWord({ seed, trace: true });
      const b = longGenerator.generateWord({ seed, trace: true });
      expect(rootStages(b.trace!)).toEqual(rootStages(a.trace!));
      expect(b.lexical!.root).toEqual(a.lexical!.root);
      expect(b.trace!.graphemeSelections).toEqual(a.trace!.graphemeSelections);
      expect(b.trace!.targetPhonemeCount).toBe(a.trace!.targetPhonemeCount);
      expect(b.trace!.syllablePlans).toEqual(a.trace!.syllablePlans);
      expect(b.trace!.attempts).toBe(a.trace!.attempts);
      expect(b.syllables).toHaveLength(a.syllables.length + 3);
    }
    const seven = longGenerator.generateWord({
      seed: 13,
      syllableCount: 7,
      trace: true,
    });
    expect(seven.trace!.syllableCount).toBe(7);
    expect(seven.syllables).toHaveLength(10);
    expect(() => longGenerator.generateWord({ syllableCount: 8 })).toThrow(
      RangeError,
    );
  });

  it("generates a word with a valid written form", () => {
    const word = generateWord();
    expect(word.written.clean).toBeTruthy();
    expect(word.written.hyphenated).toBeTruthy();
  });

  it("generates a word with a valid pronunciation", () => {
    const word = generateWord();
    expect(word.pronunciation).toBeTruthy();
  });

  it("keeps hyphenated output aligned after morphology consonant repair", () => {
    // A tighter consonant cap makes junction repairs common enough to find quickly.
    const generator = createGenerator(
      withDeletionRepairs({
        ...englishConfig,
        writtenFormConstraints: {
          ...englishConfig.writtenFormConstraints!,
          maxConsonantGraphemes: 3,
          maxConsonantLetters: 3,
        },
      }),
    );
    const { word, options } = findExample(
      (word) => {
        const realization = word.trace!.morphology?.realization;
        return (
          !!realization &&
          realization.emittedParts.some(
            (part, index) =>
              part.text !== realization.assembledParts[index].text,
          )
        );
      },
      {
        property:
          "an affixed word changed by the post-morphology consonant repair",
        limit: 3000,
        generator,
        options: { morphology: true },
      },
    );
    expect(word.written.hyphenated).toBe(word.written.clean);
    expect(
      generator.generateWord({ ...options, trace: false }).written,
    ).toEqual(word.written);
  });

  it("preserves a root-final consonant cluster before -ly with terminal-y-aware repair", () => {
    const ly = englishConfig.morphology!.suffixes.find(
      (suffix) => suffix.written === "ly",
    )!;
    const generator = createGenerator({
      ...englishConfig,
      morphology: {
        ...englishConfig.morphology!,
        prefixes: [],
        suffixes: [ly],
        templateWeights: { bare: 0, suffixed: 1, prefixed: 0, both: 0 },
      },
    });
    const rootText = (word: Word) =>
      word.trace!.morphology!.realization!.assembledParts.find(
        (part) => part.role === "root",
      )!.text;
    // Counting the terminal y as a consonant would push this run past the final-consonant cap.
    const { word, options } = findExample(
      (word) =>
        endsInConsonantLetters(rootText(word), maxFinalConsonantLetters),
      {
        property: `a one-syllable root ending in ${maxFinalConsonantLetters} consonant letters before -ly`,
        limit: 300,
        generator,
        options: { syllableCount: 1 },
      },
    );
    const root = rootText(word);
    const plain = generator.generateWord({ ...options, trace: false });
    const { trace, ...traced } = word;
    expect(plain.written.clean).toBe(`${root}ly`);
    expect(plain.written.hyphenated.replace(/&shy;/g, "")).toBe(`${root}ly`);
    expect(trace!.morphology!.realization!.assembledParts).toEqual([
      { role: "root", text: root },
      { role: "suffix", text: "ly" },
    ]);
    expect(trace!.morphology!.realization!.emittedParts).toEqual(
      trace!.morphology!.realization!.assembledParts,
    );
    const rootSyllable = plain.syllables[0];
    const rootPhonemes =
      rootSyllable.onset.length +
      rootSyllable.nucleus.length +
      rootSyllable.coda.length;
    expect(trace!.selection!.selected).toMatchObject({
      syllables: 1,
      phonemes: rootPhonemes,
      letters: root.length,
    });
    expect(trace!.attempts).toBe(trace!.selection!.attemptsExecuted - 1);
    expect(traced).toEqual(plain);
    expect(generator.generateWord({ ...options, trace: false })).toEqual(plain);
  });

  it("generates reproducible word with seed", () => {
    const word1 = generateWord({ seed: 12345 });
    const word2 = generateWord({ seed: 12345 });
    expect(word1.written.clean).toBe(word2.written.clean);
    expect(word1.pronunciation).toBe(word2.pronunciation);
  });

  it("rejects invalid forced syllable counts", () => {
    expect(() =>
      generateWord({ syllableCount: 2.5, morphology: false }),
    ).toThrow(RangeError);
    expect(() =>
      generateWord({
        syllableCount: Number.POSITIVE_INFINITY,
        morphology: false,
      }),
    ).toThrow(RangeError);
    expect(() =>
      generateWord({ syllableCount: -1, morphology: false }),
    ).toThrow(RangeError);
  });

  it("rejects invalid batch counts", () => {
    expect(() =>
      generateWords(Number.POSITIVE_INFINITY, { seed: 1, morphology: false }),
    ).toThrow(RangeError);
    expect(() => generateWords(3.2, { seed: 1, morphology: false })).toThrow(
      RangeError,
    );
    expect(() => generateWords(-1, { seed: 1, morphology: false })).toThrow(
      RangeError,
    );
    expect(() =>
      generateWords(1_000_001, { seed: 1, morphology: false }),
    ).toThrow(RangeError);
  });

  it("boundary policy decisions are deterministic for fixed seed", () => {
    const policyGenerator = createGenerator({
      ...englishConfig,
      generationWeights: {
        ...englishConfig.generationWeights,
        boundaryPolicy: {
          ...englishConfig.generationWeights.boundaryPolicy,
          equalSonorityDrop: 100,
          risingCodaDrop: 100,
        },
      },
    });

    const first = policyGenerator.generateWord({
      seed: 4242,
      morphology: false,
      trace: true,
      syllableCount: 4,
    });
    const second = policyGenerator.generateWord({
      seed: 4242,
      morphology: false,
      trace: true,
      syllableCount: 4,
    });

    expect(first.written.clean).toBe(second.written.clean);
    expect(first.pronunciation).toBe(second.pronunciation);
    expect(first.trace?.structural).toEqual(second.trace?.structural);
  });

  it("risingCodaDrop policy gates rising-coda drop events", () => {
    const alwaysDrop = createGenerator({
      ...englishConfig,
      generationWeights: {
        ...englishConfig.generationWeights,
        boundaryPolicy: {
          ...englishConfig.generationWeights.boundaryPolicy,
          risingCodaDrop: 100,
        },
      },
    });
    const neverDrop = createGenerator({
      ...englishConfig,
      generationWeights: {
        ...englishConfig.generationWeights,
        boundaryPolicy: {
          ...englishConfig.generationWeights.boundaryPolicy,
          risingCodaDrop: 0,
        },
      },
    });

    let alwaysCount = 0;
    let neverCount = 0;
    for (let s = 0; s < 4000; s++) {
      const onWord = alwaysDrop.generateWord({
        seed: s,
        morphology: false,
        trace: true,
        syllableCount: 4,
      });
      const offWord = neverDrop.generateWord({
        seed: s,
        morphology: false,
        trace: true,
        syllableCount: 4,
      });
      alwaysCount += onWord.trace!.structural.filter(
        (e) => e.event === "risingCodaBoundaryDrop",
      ).length;
      neverCount += offWord.trace!.structural.filter(
        (e) => e.event === "risingCodaBoundaryDrop",
      ).length;
    }

    expect(alwaysCount).toBeGreaterThan(0);
    expect(neverCount).toBe(0);
  });
});

describe("buildCluster function", () => {
  it("produces s + p/t/k + * onset clusters", () => {
    const attempts = 10000;
    const exceptionalClusters = ["sp", "st", "sk"];
    const foundClusters = new Set<string>();
    const allClusters = new Set<string>();

    for (let i = 0; i < attempts; i++) {
      const context: ClusterContext = {
        rand: createDefaultRng(),
        position: "onset",
        cluster: [],
        ignoreSet: new Set(),
        clusterSounds: [],
        isStartOfWord: true,
        isEndOfWord: false,
        maxLength: 3,
        syllableCount: 1,
      };
      const cluster = buildCluster(context);
      const clusterString = cluster.map((p) => p.sound).join("");

      allClusters.add(clusterString);

      // Check if the cluster starts with any special cluster and is 3 characters long
      if (
        exceptionalClusters.some((sc) => clusterString.startsWith(sc)) &&
        clusterString.length === 3
      ) {
        foundClusters.add(clusterString.slice(0, 2));
      }

      if (foundClusters.size === exceptionalClusters.length) break;
    }

    expect(foundClusters.size).toBe(exceptionalClusters.length);
    exceptionalClusters.forEach((cluster) => {
      expect(foundClusters.has(cluster)).toBe(true);
    });
  });

  it("produces *some* SSP violating clusters in codas", () => {
    const attempts = 10000;
    const exceptionalClusters = ["pt", "ps", "ks", "pt"];
    const foundClusters = new Set<string>();
    const allClusters = new Set<string>();

    for (let i = 0; i < attempts; i++) {
      const context: ClusterContext = {
        rand: createDefaultRng(),
        position: "coda",
        cluster: [],
        ignoreSet: new Set(),
        clusterSounds: [],
        isStartOfWord: false,
        isEndOfWord: true,
        maxLength: 2,
        syllableCount: 1,
      };
      const cluster = buildCluster(context);
      const clusterString = cluster.map((p) => p.sound).join("");

      allClusters.add(clusterString);

      if (
        exceptionalClusters.some((exception) =>
          clusterString.endsWith(exception),
        )
      ) {
        foundClusters.add(clusterString.slice(0, 2));
      }

      if (foundClusters.size === exceptionalClusters.length) break;
    }

    expect(foundClusters.size).toBeGreaterThan(0);
  });
});

describe("isValidCluster", () => {
  describe("should only generate attested onsets", () => {
    // With the attested onset whitelist replacing the old regex system,
    // invalid onsets are blocked during generation (buildCluster) rather
    // than by a post-hoc isValidCluster check. Verify that 10k generated
    // onsets only produce attested clusters.
    it("never generates an unattested multi-consonant onset", () => {
      const attestedSet = new Set(
        englishConfig.clusterLimits!.attestedOnsets!.map((a: string[]) =>
          a.join("|"),
        ),
      );
      for (let i = 0; i < 10000; i++) {
        const context: ClusterContext = {
          rand: createDefaultRng(),
          position: "onset",
          cluster: [],
          ignoreSet: new Set(),
          clusterSounds: [],
          isStartOfWord: true,
          isEndOfWord: false,
          maxLength: 3,
          syllableCount: 1,
        };
        const cluster = buildCluster(context);
        if (cluster.length >= 2) {
          const key = cluster.map((p) => p.sound).join("|");
          expect(attestedSet.has(key)).toBe(true);
        }
      }
    });
  });

  describe("should only generate attested codas", () => {
    it("never generates an unattested multi-consonant coda", () => {
      const attestedSet = new Set(
        englishConfig.clusterLimits!.attestedCodas!.map((a: string[]) =>
          a.join("|"),
        ),
      );
      const appendants = new Set(
        englishConfig.clusterLimits!.codaAppendants ?? [],
      );
      for (let i = 0; i < 10000; i++) {
        const context: ClusterContext = {
          rand: createDefaultRng(),
          position: "coda",
          cluster: [],
          ignoreSet: new Set(),
          clusterSounds: [],
          isStartOfWord: false,
          isEndOfWord: true,
          maxLength: 4,
          syllableCount: 1,
        };
        const cluster = buildCluster(context);
        if (cluster.length >= 2) {
          let sounds = cluster.map((p) => p.sound);
          // Strip trailing appendant for check
          if (appendants.has(sounds[sounds.length - 1]) && sounds.length > 2) {
            sounds = sounds.slice(0, -1);
          }
          if (sounds.length >= 2) {
            const key = sounds.join("|");
            expect(
              attestedSet.has(key),
              `unattested coda: ${sounds.join("+")}`,
            ).toBe(true);
          }
        }
      }
    });
  });
});
