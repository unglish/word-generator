import { describe, it, expect } from "vitest";
import { planMorphology, applyMorphology, resolvePlanForRoot } from "./index.js";
import {
  applyBoundaryTransforms,
  applyBoundaryTransformsDetailed,
  matchesAffixHost,
  matchesBoundarySyllable,
  matchesPhonologicalCondition,
} from "./attach.js";
import { snapshotAffixForm } from "./realization.js";
import { createSeededRng } from "../../utils/random.js";
import {
  MorphologyConfig,
  Affix,
  AllomorphVariant,
  BoundarySyllableCondition,
  BoundaryTransform,
  PhonologicalCondition,
  StressRules,
} from "../../config/language.js";
import { Phoneme, Syllable, WordGenerationContext } from "../../types.js";
import { phonemes as allPhonemes } from "../../elements/phonemes.js";
import { TraceCollector } from "../trace.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function findPhoneme(sound: string): Phoneme {
  const p = allPhonemes.find((ph) => ph.sound === sound);
  if (!p) throw new Error(`Phoneme "${sound}" not found`);
  return p;
}

function makeSyllable(
  onset: string[],
  nucleus: string[],
  coda: string[],
  stress?: "ˈ" | "ˌ",
): Syllable {
  return {
    onset: onset.map(findPhoneme),
    nucleus: nucleus.map(findPhoneme),
    coda: coda.map(findPhoneme),
    stress,
  };
}

function makeContext(
  syllables: Syllable[],
  written: string,
  seed: number = 1,
): WordGenerationContext {
  return {
    rand: createSeededRng(seed),
    word: {
      syllables,
      pronunciation: "",
      written: { clean: written, hyphenated: written },
    },
    syllableCount: syllables.length,
    currSyllableIndex: 0,
  };
}

function makeRuntime(
  phonemeInventory: Phoneme[] = allPhonemes,
  morphology?: MorphologyConfig,
) {
  return {
    phonemeBySound: new Map(
      phonemeInventory.map((phoneme) => [phoneme.sound, phoneme]),
    ),
    config: {
      phonemes: phonemeInventory,
      pronunciation: {
        stress: {
          primary: {
            type: "weight-sensitive",
            disyllabicWeights: [70, 30],
            polysyllabicWeights: {
              heavyPenult: 70,
              lightPenult: 30,
              antepenultHeavy: 20,
              antepenultLight: 60,
              initial: 10,
            },
          },
          secondary: {
            enabled: true,
            probability: 40,
            heavyWeight: 70,
            lightWeight: 30,
            candidateWindow: "first-three",
          },
          rhythmic: {
            enabled: true,
            probability: 40,
            requireUnstressedNeighbors: true,
          },
          nucleus: {},
        } satisfies StressRules,
        vowelReduction: undefined,
      },
      morphology,
    },
  };
}

// ---------------------------------------------------------------------------
// Shared boundary transforms (mirroring english.ts)
// ---------------------------------------------------------------------------

const Y_TO_I: BoundaryTransform = {
  name: "y-to-i",
  match: /([^aeiou])y$/i,
  replace: "$1i",
};
const DROP_SILENT_E: BoundaryTransform = {
  name: "drop-silent-e",
  match: /e$/i,
  replace: "",
};
const DOUBLE_CONSONANT: BoundaryTransform = {
  name: "double-consonant",
  match: /([^aeiou])([aeiou])([bcdfghlmnprst])$/i,
  replace: "$1$2$3$3",
  blockedBy: ["drop-silent-e"],
};

const BT_E_DOUBLE: BoundaryTransform[] = [DROP_SILENT_E, DOUBLE_CONSONANT];
const BT_Y: BoundaryTransform[] = [Y_TO_I];
const BT_ALL: BoundaryTransform[] = [Y_TO_I, DROP_SILENT_E, DOUBLE_CONSONANT];

// ---------------------------------------------------------------------------
// Test affixes
// ---------------------------------------------------------------------------

const simpleSuffix: Affix = {
  type: "suffix",
  written: "ing",
  phonemes: ["ɪ", "ŋ"],
  syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["ŋ"] }],
  syllableCount: 1,
  stressEffect: "none",
  frequency: 100,
  boundaryTransforms: BT_E_DOUBLE,
};

const simplePrefix: Affix = {
  type: "prefix",
  written: "un",
  phonemes: ["ʌ", "n"],
  syllables: [{ onset: [], nucleus: ["ʌ"], coda: ["n"] }],
  syllableCount: 1,
  stressEffect: "secondary",
  frequency: 100,
};

const edSuffix: Affix = {
  type: "suffix",
  written: "ed",
  phonemes: ["d"],
  syllables: [],
  syllableCount: 0,
  stressEffect: "none",
  frequency: 70,
  boundaryTransforms: BT_E_DOUBLE,
  allomorphs: [
    {
      phonologicalCondition: { position: "preceding", voiced: false },
      phonemes: ["t"],
      syllables: [],
      syllableCount: 0,
    },
    {
      phonologicalCondition: { position: "preceding", voiced: true },
      phonemes: ["d"],
      syllables: [],
      syllableCount: 0,
    },
    {
      phonologicalCondition: {
        position: "preceding",
        manner: ["stop"],
        place: ["alveolar"],
      },
      phonemes: ["ɪ", "d"],
      syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["d"] }],
      syllableCount: 1,
      written: "ed",
    },
  ],
};

const sSuffix: Affix = {
  type: "suffix",
  written: "s",
  phonemes: ["z"],
  syllables: [],
  syllableCount: 0,
  stressEffect: "none",
  frequency: 100,
  allomorphs: [
    {
      phonologicalCondition: { position: "preceding", voiced: false },
      phonemes: ["s"],
      syllables: [],
      syllableCount: 0,
    },
    {
      phonologicalCondition: { position: "preceding", voiced: true },
      phonemes: ["z"],
      syllables: [],
      syllableCount: 0,
    },
    {
      phonologicalCondition: {
        position: "preceding",
        manner: ["sibilant", "affricate"],
      },
      phonemes: ["ɪ", "z"],
      syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["z"] }],
      syllableCount: 1,
      written: "es",
    },
  ],
};

const inPrefix: Affix = {
  type: "prefix",
  written: "in",
  phonemes: ["ɪ", "n"],
  syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["n"] }],
  syllableCount: 1,
  stressEffect: "secondary",
  frequency: 50,
  allomorphs: [
    {
      phonologicalCondition: { position: "following", place: ["bilabial"] },
      phonemes: ["ɪ", "m"],
      syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["m"] }],
      syllableCount: 1,
      written: "im",
    },
  ],
};

const tionSuffix: Affix = {
  type: "suffix",
  written: "tion",
  phonemes: ["ʃ", "ə", "n"],
  syllables: [{ onset: ["ʃ"], nucleus: ["ə"], coda: ["n"] }],
  syllableCount: 1,
  stressEffect: "attract-preceding",
  frequency: 80,
};

const itySuffix: Affix = {
  type: "suffix",
  written: "ity",
  phonemes: ["ɪ", "t", "i:"],
  syllables: [
    { onset: [], nucleus: ["ɪ"], coda: [] },
    { onset: ["t"], nucleus: ["i:"], coda: [] },
  ],
  syllableCount: 2,
  stressEffect: "attract-preceding",
  frequency: 18,
  morphophonemicRules: [
    {
      name: "ity-velar-softening",
      phonologicalCondition: {
        position: "preceding",
        voiced: false,
        manner: ["stop"],
        place: ["velar"],
      },
      replaceSound: "s",
      writtenMatch: /(c|k|ck)$/i,
      writtenReplace: "s",
    },
    {
      name: "ity-diphthong-flattening",
      target: "nucleus",
      phonologicalCondition: { position: "preceding", sounds: ["aɪ"] },
      replaceSound: "ɪ",
      writtenMatch: /ine$/i,
      writtenReplace: "in",
    },
  ],
};

function makeConfig(
  overrides: Partial<MorphologyConfig> = {},
): MorphologyConfig {
  return {
    enabled: true,
    prefixes: [simplePrefix],
    suffixes: [simpleSuffix],
    templateWeights: { bare: 0, suffixed: 100, prefixed: 0, both: 0 },
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("morphology", () => {
  describe("planMorphology", () => {
    it("template selection respects weights (bare=100)", () => {
      const config = makeConfig({
        templateWeights: { bare: 100, suffixed: 0, prefixed: 0, both: 0 },
      });
      const rand = createSeededRng(42);
      const { plan } = planMorphology(config, rand);
      expect(plan.template).toBe("bare");
    });

    it("template selection respects weights (suffixed=100)", () => {
      const config = makeConfig({
        templateWeights: { bare: 0, suffixed: 100, prefixed: 0, both: 0 },
      });
      const rand = createSeededRng(42);
      const { plan } = planMorphology(config, rand);
      expect(plan.template).toBe("suffixed");
      expect(plan.suffix).toBeDefined();
    });

    it("syllable count adjustment for suffixed", () => {
      const config = makeConfig({ suffixes: [simpleSuffix] });
      const rand = createSeededRng(42);
      const { syllableReduction } = planMorphology(config, rand);
      expect(syllableReduction).toBe(1);
    });
  });

  describe("suffix attachment", () => {
    it("produces correct written form", () => {
      const rt = makeRuntime();
      const ctx = makeContext(
        [makeSyllable(["b", "l"], ["ɔ"], ["r", "k"])],
        "blork",
      );
      const plan = { template: "suffixed" as const, suffix: simpleSuffix };
      applyMorphology(rt, ctx, plan);
      expect(ctx.word.written.clean).toBe("blorking");
    });
  });

  describe("prefix attachment", () => {
    it("produces correct written form", () => {
      const rt = makeRuntime();
      const ctx = makeContext(
        [makeSyllable(["b", "l"], ["ɔ"], ["r", "k"])],
        "blork",
      );
      const plan = { template: "prefixed" as const, prefix: simplePrefix };
      applyMorphology(rt, ctx, plan);
      expect(ctx.word.written.clean).toBe("unblork");
    });
  });

  describe("both prefix+suffix", () => {
    it("produces correct written form", () => {
      const rt = makeRuntime();
      const ctx = makeContext(
        [makeSyllable(["b", "l"], ["ɔ"], ["r", "k"])],
        "blork",
      );
      const plan = {
        template: "both" as const,
        prefix: simplePrefix,
        suffix: simpleSuffix,
      };
      applyMorphology(rt, ctx, plan);
      expect(ctx.word.written.clean).toBe("unblorking");
    });
  });

  describe("allomorph selection", () => {
    it("-ed after voiceless → /t/", () => {
      const rt = makeRuntime();
      const ctx = makeContext([makeSyllable(["b"], ["ɔ"], ["k"])], "bock");
      const plan = { template: "suffixed" as const, suffix: edSuffix };
      applyMorphology(rt, ctx, plan);
      const lastSyl = ctx.word.syllables[ctx.word.syllables.length - 1];
      const lastCodaSound = lastSyl.coda[lastSyl.coda.length - 1]?.sound;
      expect(lastCodaSound).toBe("t");
      expect(ctx.word.written.clean).toBe("bocked");
    });

    it("-ed after voiced → /d/", () => {
      const rt = makeRuntime();
      const ctx = makeContext([makeSyllable(["t"], ["æ"], ["b"])], "tab");
      const plan = { template: "suffixed" as const, suffix: edSuffix };
      applyMorphology(rt, ctx, plan);
      const lastSyl = ctx.word.syllables[ctx.word.syllables.length - 1];
      const lastCodaSound = lastSyl.coda[lastSyl.coda.length - 1]?.sound;
      expect(lastCodaSound).toBe("d");
    });

    it("-ed after alveolar stop → /ɪd/", () => {
      const rt = makeRuntime();
      const ctx = makeContext([makeSyllable(["b"], ["æ"], ["t"])], "bat");
      const plan = { template: "suffixed" as const, suffix: edSuffix };
      applyMorphology(rt, ctx, plan);
      expect(ctx.word.written.clean).toBe("batted");
      expect(ctx.word.syllables.length).toBe(2);
    });

    it("-s after sibilant → 'es'", () => {
      const rt = makeRuntime();
      const sPhoneme = findPhoneme("s");
      const ctx = makeContext(
        [
          {
            onset: [findPhoneme("b")],
            nucleus: [findPhoneme("ʌ")],
            coda: [sPhoneme],
            stress: undefined,
          },
        ],
        "bus",
      );
      const plan = { template: "suffixed" as const, suffix: sSuffix };
      applyMorphology(rt, ctx, plan);
      expect(ctx.word.written.clean).toBe("buses");
    });

    it("-s after consonant+y → -ies with /z/ (not /ɪz/)", () => {
      const rt = makeRuntime();
      const yToIEs: BoundaryTransform = {
        name: "y-to-i",
        match: /([^aeiou])y$/i,
        replace: "$1i",
        affixWritten: "es",
      };
      const cryS: Affix = {
        ...sSuffix,
        boundaryTransforms: [yToIEs],
      };
      const ctx = makeContext([makeSyllable(["k", "r"], ["aɪ"], [])], "cry");
      const plan = { template: "suffixed" as const, suffix: cryS };
      const result = applyMorphology(rt, ctx, plan);
      expect(ctx.word.written.clean).toBe("cries");
      expect(result.parts).toEqual([
        { role: "root", text: "cri" },
        { role: "suffix", text: "es" },
      ]);
      expect(result.suffix?.resolved.written).toBe("es");
      // Voice allomorph /z/ stays; do not take the sibilant /ɪz/ syllable.
      expect(result.suffix?.resolved.phonemes).toEqual(["z"]);
      expect(result.suffix?.resolved.syllableCount).toBe(0);
      expect(ctx.word.syllables.length).toBe(1);
    });

    it("-s after vowel+y keeps y and -s", () => {
      const rt = makeRuntime();
      const yToIEs: BoundaryTransform = {
        name: "y-to-i",
        match: /([^aeiou])y$/i,
        replace: "$1i",
        affixWritten: "es",
      };
      const playS: Affix = {
        ...sSuffix,
        boundaryTransforms: [yToIEs],
      };
      const ctx = makeContext([makeSyllable(["p", "l"], ["eɪ"], [])], "play");
      applyMorphology(rt, ctx, { template: "suffixed" as const, suffix: playS });
      expect(ctx.word.written.clean).toBe("plays");
    });

    it("-ed after consonant+y → y-to-i", () => {
      const rt = makeRuntime();
      const cryEd: Affix = {
        ...edSuffix,
        boundaryTransforms: [Y_TO_I, ...BT_E_DOUBLE],
      };
      const ctx = makeContext([makeSyllable(["k", "r"], ["aɪ"], [])], "cry");
      applyMorphology(rt, ctx, { template: "suffixed" as const, suffix: cryEd });
      expect(ctx.word.written.clean).toBe("cried");
    });

    it("-ing after consonant+y keeps y", () => {
      const rt = makeRuntime();
      const ctx = makeContext([makeSyllable(["k", "r"], ["aɪ"], [])], "cry");
      applyMorphology(rt, ctx, {
        template: "suffixed" as const,
        suffix: simpleSuffix, // -ing with BT_E_DOUBLE only
      });
      expect(ctx.word.written.clean).toBe("crying");
    });

    it("in- before bilabial → 'im'", () => {
      const rt = makeRuntime();
      const ctx = makeContext([makeSyllable(["b"], ["ɔ"], ["l"])], "bol");
      const plan = { template: "prefixed" as const, prefix: inPrefix };
      applyMorphology(rt, ctx, plan);
      expect(ctx.word.written.clean).toBe("imbol");
    });
  });

  describe("boundary rules", () => {
    it("dropSilentE", () => {
      const rt = makeRuntime();
      const ctx = makeContext([makeSyllable(["b"], ["eɪ"], ["k"])], "bake");
      const plan = { template: "suffixed" as const, suffix: simpleSuffix };
      applyMorphology(rt, ctx, plan);
      expect(ctx.word.written.clean).toBe("baking");
    });

    it("doubleConsonant", () => {
      const rt = makeRuntime();
      const ctx = makeContext([makeSyllable(["s", "t"], ["ɑ"], ["p"])], "stop");
      const plan = { template: "suffixed" as const, suffix: simpleSuffix };
      applyMorphology(rt, ctx, plan);
      expect(ctx.word.written.clean).toBe("stopping");
    });

    it("yToI", () => {
      const rt = makeRuntime();
      const nessSuffix: Affix = {
        type: "suffix",
        written: "ness",
        phonemes: ["n", "ə", "s"],
        syllables: [{ onset: ["n"], nucleus: ["ə"], coda: ["s"] }],
        syllableCount: 1,
        stressEffect: "none",
        frequency: 60,
        boundaryTransforms: BT_Y,
      };
      const ctx = makeContext(
        [makeSyllable(["h"], ["æ"], []), makeSyllable(["p"], ["i:"], [])],
        "happy",
      );
      const plan = { template: "suffixed" as const, suffix: nessSuffix };
      applyMorphology(rt, ctx, plan);
      expect(ctx.word.written.clean).toBe("happiness");
    });

    it("applies prefix boundary transforms to root written form", () => {
      const rt = makeRuntime();
      const prePrefix: Affix = {
        type: "prefix",
        written: "pre",
        phonemes: ["p", "r", "i:"],
        syllables: [{ onset: ["p", "r"], nucleus: ["i:"], coda: [] }],
        syllableCount: 1,
        stressEffect: "secondary",
        frequency: 30,
        boundaryTransforms: [
          { name: "drop-initial-a", match: /^a/i, replace: "" },
        ],
      };
      const ctx = makeContext([makeSyllable([], ["æ"], ["k"])], "ack");
      const plan = { template: "prefixed" as const, prefix: prePrefix };
      applyMorphology(rt, ctx, plan);
      expect(ctx.word.written.clean).toBe("preck");
    });
  });

  describe("morphology boundary hiatus fallback", () => {
    const rePrefix: Affix = {
      type: "prefix",
      written: "re",
      phonemes: ["r", "ɪ"],
      syllables: [{ onset: ["r"], nucleus: ["ɪ"], coda: [] }],
      syllableCount: 1,
      stressEffect: "secondary",
      frequency: 40,
    };
    const erSuffix: Affix = {
      type: "suffix",
      written: "er",
      phonemes: ["ɚ"],
      syllables: [{ onset: [], nucleus: ["ɚ"], coda: [] }],
      syllableCount: 1,
      stressEffect: "none",
      frequency: 40,
    };
    const defaultBoundaryPolicy: MorphologyConfig = {
      enabled: true,
      prefixes: [],
      suffixes: [],
      templateWeights: { bare: 100, suffixed: 0, prefixed: 0, both: 0 },
      boundaryPolicy: {
        enablePrefixRootFallback: true,
        enableRootSuffixFallback: true,
        fallbackBridgeOnsets: [["h", 100]],
      },
    };

    const makeTracedContext = (syllables: Syllable[], written: string) => {
      const trace = new TraceCollector();
      const ctx = makeContext(syllables, written);
      ctx.trace = trace;
      return { ctx, trace };
    };

    it("inserts /h/ at prefix→root boundary when both sides are vowel-adjacent", () => {
      const { ctx, trace } = makeTracedContext(
        [makeSyllable([], ["æ"], ["t"])],
        "at",
      );
      applyMorphology(makeRuntime(), ctx, {
        template: "prefixed" as const,
        prefix: rePrefix,
      });
      expect(ctx.word.syllables[1].onset[0]?.sound).toBe("h");
      expect(
        trace.structural.some((s) => s.event === "morphPrefixHiatusFallback"),
      ).toBe(true);
    });

    it("inserts /h/ at root→suffix boundary when both sides are vowel-adjacent", () => {
      const { ctx, trace } = makeTracedContext(
        [makeSyllable(["b"], ["eɪ"], [])],
        "bae",
      );
      applyMorphology(makeRuntime(), ctx, {
        template: "suffixed" as const,
        suffix: erSuffix,
      });
      expect(ctx.word.syllables[1].onset[0]?.sound).toBe("h");
      expect(
        trace.structural.some((s) => s.event === "morphSuffixHiatusFallback"),
      ).toBe(true);
    });

    it("does not insert bridge when prefix→root fallback is disabled", () => {
      const { ctx, trace } = makeTracedContext(
        [makeSyllable([], ["æ"], ["t"])],
        "at",
      );
      const rt = makeRuntime(allPhonemes, {
        ...defaultBoundaryPolicy,
        boundaryPolicy: {
          ...defaultBoundaryPolicy.boundaryPolicy!,
          enablePrefixRootFallback: false,
        },
      });

      applyMorphology(rt, ctx, {
        template: "prefixed" as const,
        prefix: rePrefix,
      });

      expect(ctx.word.syllables[1].onset.length).toBe(0);
      expect(
        trace.structural.some((s) => s.event === "morphPrefixHiatusFallback"),
      ).toBe(false);
    });
  });

  describe("stress effects", () => {
    it("attract-preceding shifts primary stress", () => {
      const rt = makeRuntime();
      const ctx = makeContext(
        [makeSyllable(["b"], ["ɔ"], [], "ˈ"), makeSyllable(["l"], ["ɪ"], [])],
        "boli",
      );
      const plan = { template: "suffixed" as const, suffix: tionSuffix };
      applyMorphology(rt, ctx, plan);
      expect(ctx.word.syllables[1].stress).toBe("ˈ");
      expect(ctx.word.syllables[0].stress).toBe("ˌ");
    });
  });

  describe("bare template", () => {
    it("returns word unchanged", () => {
      const rt = makeRuntime();
      const ctx = makeContext([makeSyllable(["b"], ["ɔ"], ["k"])], "bock");
      const originalWritten = ctx.word.written.clean;
      const plan = { template: "bare" as const };
      applyMorphology(rt, ctx, plan);
      expect(ctx.word.written.clean).toBe(originalWritten);
    });
  });

  describe("syllable count adjustment", () => {
    it("suffixed word targets fewer root syllables", () => {
      const config = makeConfig({
        suffixes: [{ ...simpleSuffix, syllableCount: 2 }],
      });
      const rand = createSeededRng(42);
      const { syllableReduction } = planMorphology(config, rand);
      expect(syllableReduction).toBe(2);
    });

    it("both prefix+suffix reduces by combined count", () => {
      const config = makeConfig({
        prefixes: [simplePrefix],
        suffixes: [simpleSuffix],
        templateWeights: { bare: 0, suffixed: 0, prefixed: 0, both: 100 },
      });
      const rand = createSeededRng(42);
      const { syllableReduction } = planMorphology(config, rand);
      expect(syllableReduction).toBe(2);
    });
  });

  describe("affricate sibilant allomorph", () => {
    it("-s after affricate /tʃ/ → 'es' (sibilant allomorph)", () => {
      const rt = makeRuntime();
      const ctx = makeContext([makeSyllable(["b"], ["ɔ"], ["tʃ"])], "botch");
      const plan = { template: "suffixed" as const, suffix: sSuffix };
      applyMorphology(rt, ctx, plan);
      expect(ctx.word.written.clean).toBe("botches");
    });
  });

  describe("dropSilentE prevents doubleConsonant", () => {
    it("dropSilentE prevents doubleConsonant", () => {
      const rt = makeRuntime();
      const ctx = makeContext([makeSyllable(["d"], ["aɪ"], ["n"])], "dine");
      const plan = { template: "suffixed" as const, suffix: simpleSuffix };
      applyMorphology(rt, ctx, plan);
      expect(ctx.word.written.clean).toBe("dining");
    });
  });

  describe("morphophonemic alternations", () => {
    it("applies velar softening before -ity", () => {
      const rt = makeRuntime();
      const ctx = makeContext([makeSyllable(["b"], ["æ"], ["k"])], "bak");
      applyMorphology(rt, ctx, {
        template: "suffixed" as const,
        suffix: itySuffix,
      });
      expect(ctx.word.written.clean).toBe("basity");
      expect(ctx.word.syllables[0].coda[0]?.sound).toBe("s");
    });

    it("does not apply velar softening to voiced /g/ before -ity", () => {
      const rt = makeRuntime();
      const ctx = makeContext([makeSyllable(["b"], ["æ"], ["g"])], "bag");
      applyMorphology(rt, ctx, {
        template: "suffixed" as const,
        suffix: itySuffix,
      });
      expect(ctx.word.written.clean).toBe("bagity");
      expect(ctx.word.syllables[0].coda[0]?.sound).toBe("g");
    });

    it("applies nucleus flattening before -ity and records trace evidence", () => {
      const rt = makeRuntime();
      const trace = new TraceCollector();
      trace.morphologyTrace = {
        template: "suffixed",
        suffix: "ity",
        syllableReduction: 2,
      };
      const ctx = makeContext([makeSyllable(["d"], ["aɪ"], ["n"])], "dine");
      ctx.trace = trace;
      applyMorphology(rt, ctx, {
        template: "suffixed" as const,
        suffix: itySuffix,
      });

      expect(ctx.word.written.clean).toBe("dinity");
      expect(ctx.word.syllables[0].nucleus[0]?.sound).toBe("ɪ");
      expect(
        trace.morphologyTrace.alternations?.some(
          (a) =>
            a.rule === "ity-diphthong-flattening" &&
            a.soundBefore === "aɪ" &&
            a.soundAfter === "ɪ",
        ),
      ).toBe(true);
    });
  });

  describe("maximal onset resyllabification", () => {
    it("-able syllables use maximal onset (/ə.bəl/ not /əb.əl/)", () => {
      const rt = makeRuntime();
      const ableSuffix: Affix = {
        type: "suffix",
        written: "able",
        phonemes: ["ə", "b", "ə", "l"],
        syllables: [
          { onset: [], nucleus: ["ə"], coda: [] },
          { onset: ["b"], nucleus: ["ə"], coda: ["l"] },
        ],
        syllableCount: 2,
        stressEffect: "none",
        frequency: 40,
        boundaryTransforms: BT_ALL,
      };
      const ctx = makeContext([makeSyllable(["t"], ["ɛ"], ["s", "t"])], "test");
      const plan = { template: "suffixed" as const, suffix: ableSuffix };
      applyMorphology(rt, ctx, plan);
      const affixSyls = ctx.word.syllables.slice(1);
      expect(affixSyls[0].coda.length).toBe(0);
      expect(affixSyls[1].onset[0]?.sound).toBe("b");
    });
  });
});

// ---------------------------------------------------------------------------
// Boundary-syllable allomorphs and affix syllable stress
// ---------------------------------------------------------------------------

describe("boundary-syllable allomorphs", () => {
  const arySuffix: Affix = {
    type: "suffix",
    written: "ary",
    phonemes: ["ɛ", "r", "i:"],
    syllables: [
      { onset: [], nucleus: ["ɛ"], coda: ["r"], stress: "secondary" },
      { onset: [], nucleus: ["i:"], coda: [] },
    ],
    syllableCount: 2,
    stressEffect: "none",
    frequency: 1,
    allomorphs: [
      {
        boundarySyllable: { stress: ["primary", "secondary"] },
        phonemes: ["ɚ", "i:"],
        syllables: [
          { onset: [], nucleus: ["ɚ"], coda: [] },
          { onset: [], nucleus: ["i:"], coda: [] },
        ],
        syllableCount: 2,
      },
    ],
  };
  const suffixSounds = (syllables: Syllable[]) =>
    syllables.slice(-2).map((syllable) => ({
      stress: syllable.stress,
      sounds: [...syllable.onset, ...syllable.nucleus, ...syllable.coda].map(({ sound }) => sound),
    }));

  it("keeps the secondary-stressed base after an unstressed root syllable", () => {
    const ctx = makeContext(
      [makeSyllable(["m"], ["ɪ"], [], "ˈ"), makeSyllable(["l"], ["ɪ"], ["t"])],
      "milit",
    );
    const result = applyMorphology(makeRuntime(), ctx, { template: "suffixed", suffix: arySuffix });
    expect(result.suffix?.allomorphIndex).toBeNull();
    expect(result.suffix?.planned.syllables?.[0].stress).toBe("secondary");
    expect(result.suffix?.resolved.syllables?.[0].stress).toBe("secondary");
    expect(result.suffix?.resolved.syllables?.[1].stress).toBeUndefined();
    expect(suffixSounds(ctx.word.syllables)).toEqual([
      { stress: "ˌ", sounds: ["ɛ", "r"] },
      { stress: undefined, sounds: ["i:"] },
    ]);
    expect(ctx.word.written.clean).toBe("military");
  });

  it.each([
    ["primary", [makeSyllable(["b"], ["aɪ"], ["n"], "ˈ")]],
    ["secondary", [makeSyllable(["k"], ["æ"], [], "ˈ"), makeSyllable(["t"], ["ɛ"], ["g"], "ˌ")]],
  ])("reduces to /ɚ.i:/ after a %s-stressed root syllable", (_level, root) => {
    const ctx = makeContext(root, "root");
    const result = applyMorphology(makeRuntime(), ctx, { template: "suffixed", suffix: arySuffix });
    expect(result.suffix?.allomorphIndex).toBe(0);
    expect(result.suffix?.resolved.phonemes).toEqual(["ɚ", "i:"]);
    expect(result.suffix?.planned.syllables?.[0].stress).toBe("secondary");
    expect(result.suffix?.resolved.syllables?.map(({ stress }) => stress)).toEqual([undefined, undefined]);
    expect(suffixSounds(ctx.word.syllables)).toEqual([
      { stress: undefined, sounds: ["ɚ"] },
      { stress: undefined, sounds: ["i:"] },
    ]);
  });

  it("reads a prefix's condition on the root's first syllable", () => {
    const unstressedOpening: Affix = {
      type: "prefix",
      written: "ko",
      phonemes: ["k", "əʊ"],
      syllables: [{ onset: ["k"], nucleus: ["əʊ"], coda: [] }],
      syllableCount: 1,
      stressEffect: "none",
      frequency: 1,
      allomorphs: [
        {
          boundarySyllable: { stress: ["unstressed"] },
          phonemes: ["k", "ə"],
          syllables: [{ onset: ["k"], nucleus: ["ə"], coda: [] }],
          syllableCount: 1,
          written: "ka",
        },
      ],
    };
    const prefixed = (root: Syllable[]) => {
      const ctx = makeContext(root, "root");
      return applyMorphology(makeRuntime(), ctx, { template: "prefixed", prefix: unstressedOpening });
    };
    const before = prefixed([makeSyllable(["b"], ["ə"], []), makeSyllable(["l"], ["ɔ"], ["ŋ"], "ˈ")]);
    const after = prefixed([makeSyllable(["b"], ["ɔ"], [], "ˈ"), makeSyllable(["l"], ["ə"], ["ŋ"])]);
    expect(before.prefix?.allomorphIndex).toBe(0);
    expect(before.prefix?.resolved.written).toBe("ka");
    expect(after.prefix?.allomorphIndex).toBeNull();
    expect(after.prefix?.resolved.written).toBe("ko");
  });

  describe("specificity", () => {
    const variant = (
      written: string,
      condition: Partial<Pick<AllomorphVariant, "phonologicalCondition" | "boundarySyllable">>,
    ): AllomorphVariant => ({
      ...condition,
      phonemes: ["z"],
      syllables: [],
      syllableCount: 0,
      written,
    }) as AllomorphVariant;
    const stressed = { stress: ["primary" as const] };
    // Least specific first, so the array order cannot explain the choice.
    const ranked: Affix = {
      type: "suffix",
      written: "base",
      phonemes: ["z"],
      syllables: [],
      syllableCount: 0,
      stressEffect: "none",
      frequency: 1,
      allomorphs: [
        variant("syllable", { boundarySyllable: stressed }),
        variant("voiced", { phonologicalCondition: { position: "preceding", voiced: true } }),
        variant("voiced-syllable", {
          phonologicalCondition: { position: "preceding", voiced: true },
          boundarySyllable: stressed,
        }),
        variant("nasal", { phonologicalCondition: { position: "preceding", manner: ["nasal"] } }),
      ],
    };
    const select = (root: Syllable[]) => {
      const result = applyMorphology(makeRuntime(), makeContext(root, "root"), { template: "suffixed", suffix: ranked });
      return { index: result.suffix?.allomorphIndex, written: result.suffix?.resolved.written };
    };

    it.each([
      ["a manner condition over voicing plus a syllable", [makeSyllable(["b"], ["ɔ"], ["n"], "ˈ")], 3, "nasal"],
      ["voicing plus a syllable over voicing alone", [makeSyllable(["b"], ["ɔ"], ["b"], "ˈ")], 2, "voiced-syllable"],
      ["voicing alone when the syllable condition fails",
        [makeSyllable(["b"], ["ɔ"], [], "ˈ"), makeSyllable(["b"], ["ə"], ["b"])], 1, "voiced"],
      ["a syllable condition alone when the phoneme condition fails", [makeSyllable(["b"], ["ɔ"], ["s"], "ˈ")], 0, "syllable"],
    ])("prefers %s", (_case, root, index, written) => {
      expect(select(root)).toEqual({ index, written });
    });

    it("selects nothing when a combined variant's phoneme condition fails", () => {
      const combinedOnly: Affix = { ...ranked, allomorphs: [ranked.allomorphs![2]] };
      const result = applyMorphology(
        makeRuntime(),
        makeContext([makeSyllable(["b"], ["ɔ"], ["s"], "ˈ")], "bos"),
        { template: "suffixed", suffix: combinedOnly },
      );
      expect(result.suffix?.allomorphIndex).toBeNull();
    });
  });

  it("snapshots affix syllable stress without sharing arrays", () => {
    const form = {
      written: "ary",
      phonemes: [...arySuffix.phonemes],
      syllables: arySuffix.syllables!.map((syllable) => ({ ...syllable })),
      syllableCount: 2,
    };
    const snapshot = snapshotAffixForm(form);
    expect(snapshot.syllables).toEqual([
      { onset: [], nucleus: ["ɛ"], coda: ["r"], stress: "secondary" },
      { onset: [], nucleus: ["i:"], coda: [] },
    ]);
    expect(snapshot.syllables![1]).not.toHaveProperty("stress");
    snapshot.syllables![0].nucleus.push("x");
    expect(form.syllables[0].nucleus).toEqual(["ɛ"]);
  });
});

// ---------------------------------------------------------------------------
// applyBoundaryTransforms unit tests
// ---------------------------------------------------------------------------

describe("applyBoundaryTransforms", () => {
  it("y-to-i transforms consonant+y endings", () => {
    expect(applyBoundaryTransforms("happy", [Y_TO_I])).toBe("happi");
  });

  it("y-to-i does NOT transform vowel+y endings", () => {
    expect(applyBoundaryTransforms("play", [Y_TO_I])).toBe("play");
  });

  it("affixWritten overrides the affix spelling when y-to-i fires", () => {
    const yToIEs: BoundaryTransform = {
      ...Y_TO_I,
      affixWritten: "es",
    };
    expect(applyBoundaryTransformsDetailed("cry", [yToIEs])).toEqual({
      written: "cri",
      affixWritten: "es",
      fired: ["y-to-i"],
    });
    expect(applyBoundaryTransformsDetailed("play", [yToIEs])).toEqual({
      written: "play",
      affixWritten: undefined,
      fired: [],
    });
  });

  it("matches affix conditions against the preceding transform's spelling override", () => {
    const transforms: BoundaryTransform[] = [
      { ...Y_TO_I, affixWritten: "es" },
      { name: "second-rewrite", match: /i$/, replace: "ie", affixMatch: /^e/ },
    ];
    expect(applyBoundaryTransformsDetailed("cry", transforms, undefined, "s")).toEqual({
      written: "crie",
      affixWritten: "es",
      fired: ["y-to-i", "second-rewrite"],
    });
  });

  it("drop-silent-e removes trailing e", () => {
    expect(applyBoundaryTransforms("bake", [DROP_SILENT_E])).toBe("bak");
  });

  it("double-consonant doubles final consonant after single vowel", () => {
    expect(applyBoundaryTransforms("stop", [DOUBLE_CONSONANT])).toBe("stopp");
  });

  it("double-consonant does not double after two vowels", () => {
    expect(applyBoundaryTransforms("boat", [DOUBLE_CONSONANT])).toBe("boat");
  });

  it("double-consonant does not double excluded consonants", () => {
    expect(applyBoundaryTransforms("lov", [DOUBLE_CONSONANT])).toBe("lov");
  });

  it("blockedBy prevents double-consonant when drop-silent-e fired", () => {
    const result = applyBoundaryTransforms("dine", [
      DROP_SILENT_E,
      DOUBLE_CONSONANT,
    ]);
    expect(result).toBe("din");
  });

  it("all three transforms together", () => {
    expect(applyBoundaryTransforms("happy", BT_ALL)).toBe("happi");
    expect(applyBoundaryTransforms("bake", BT_ALL)).toBe("bak");
    expect(applyBoundaryTransforms("stop", BT_ALL)).toBe("stopp");
  });

  it("transforms run in order", () => {
    expect(applyBoundaryTransforms("cry", BT_ALL)).toBe("cri");
  });
});

// ---------------------------------------------------------------------------
// matchesPhonologicalCondition unit tests
// ---------------------------------------------------------------------------

describe("matchesPhonologicalCondition", () => {
  const voicelessStop = findPhoneme("p");
  const voicedStop = findPhoneme("b");
  const sibilant = findPhoneme("s");
  const affricate = findPhoneme("tʃ");
  const alveolarStop = findPhoneme("t");

  it("preceding + voiced=false matches voiceless phoneme (suffix context)", () => {
    const cond: PhonologicalCondition = {
      position: "preceding",
      voiced: false,
    };
    expect(matchesPhonologicalCondition(cond, voicelessStop, false)).toBe(true);
    expect(matchesPhonologicalCondition(cond, voicedStop, false)).toBe(false);
  });

  it("preceding condition returns false in prefix context", () => {
    const cond: PhonologicalCondition = {
      position: "preceding",
      voiced: false,
    };
    expect(matchesPhonologicalCondition(cond, voicelessStop, true)).toBe(false);
  });

  it("preceding + voiced=true matches voiced phoneme", () => {
    const cond: PhonologicalCondition = { position: "preceding", voiced: true };
    expect(matchesPhonologicalCondition(cond, voicedStop, false)).toBe(true);
    expect(matchesPhonologicalCondition(cond, voicelessStop, false)).toBe(
      false,
    );
  });

  it("manner constraint matches sibilant and affricate", () => {
    const cond: PhonologicalCondition = {
      position: "preceding",
      manner: ["sibilant", "affricate"],
    };
    expect(matchesPhonologicalCondition(cond, sibilant, false)).toBe(true);
    expect(matchesPhonologicalCondition(cond, affricate, false)).toBe(true);
    expect(matchesPhonologicalCondition(cond, voicelessStop, false)).toBe(
      false,
    );
  });

  it("manner + place constraint matches alveolar stop", () => {
    const cond: PhonologicalCondition = {
      position: "preceding",
      manner: ["stop"],
      place: ["alveolar"],
    };
    expect(matchesPhonologicalCondition(cond, alveolarStop, false)).toBe(true);
    expect(matchesPhonologicalCondition(cond, voicelessStop, false)).toBe(
      false,
    );
  });

  it("following + place constraint matches bilabial in prefix context", () => {
    const cond: PhonologicalCondition = {
      position: "following",
      place: ["bilabial"],
    };
    expect(matchesPhonologicalCondition(cond, voicedStop, true)).toBe(true);
    expect(matchesPhonologicalCondition(cond, alveolarStop, true)).toBe(false);
  });

  it("following condition returns false in suffix context", () => {
    const cond: PhonologicalCondition = {
      position: "following",
      place: ["bilabial"],
    };
    expect(matchesPhonologicalCondition(cond, voicedStop, false)).toBe(false);
  });

  it("sounds constraint matches exact sounds only", () => {
    const cond: PhonologicalCondition = {
      position: "preceding",
      sounds: ["aɪ"],
    };
    expect(matchesPhonologicalCondition(cond, findPhoneme("aɪ"), false)).toBe(
      true,
    );
    expect(matchesPhonologicalCondition(cond, findPhoneme("ɪ"), false)).toBe(
      false,
    );
  });
});

describe("affix phoneme lookup ownership", () => {
  it.each([false, true])(
    "creates fresh unknown phones for each occurrence (template=%s)",
    (templates) => {
      const rt = makeRuntime();
      const ctx = makeContext([makeSyllable(["b"], ["æ"], ["t"])], "bat");
      const suffix: Affix = {
        ...simpleSuffix,
        phonemes: ["unknown", "unknown"],
        syllableCount: templates ? 1 : 0,
        syllables: templates
          ? [{ onset: [], nucleus: ["unknown"], coda: ["unknown"] }]
          : undefined,
        stressEffect: "none",
      };
      applyMorphology(rt, ctx, { template: "suffixed", suffix });
      const unknowns = ctx.word.syllables
        .flatMap((s) => [...s.onset, ...s.nucleus, ...s.coda])
        .filter((p) => p.sound === "unknown");
      expect(unknowns).toHaveLength(2);
      expect(unknowns[0]).toEqual(unknowns[1]);
      expect(unknowns[0]).not.toBe(unknowns[1]);
      expect(unknowns[0]).toMatchObject({
        voiced: true,
        mannerOfArticulation: "midVowel",
        placeOfArticulation: "central",
      });
    },
  );
});

describe("affix host conditions", () => {
  const CLOSED_OR_RHOTIC: BoundarySyllableCondition[] = [{ coda: {} }, { nucleus: { sounds: ["ɚ"] } }];
  const latinate = (written: string, frequency = 10): Affix => ({
    ...simpleSuffix,
    written,
    boundaryTransforms: undefined,
    frequency,
    hostCondition: CLOSED_OR_RHOTIC,
  });
  const native = (written: string, frequency = 10): Affix => ({ ...simpleSuffix, written, boundaryTransforms: undefined, frequency });
  const openSchwa = makeSyllable(["f"], ["ə"], []);
  const closed = makeSyllable(["b"], ["æ"], ["t"]);
  const openRhotic = makeSyllable(["b"], ["ɚ"], []);

  /** A fixed draw sequence that counts how many numbers were taken. */
  function scriptedRng(...values: number[]) {
    let draws = 0;
    const rand = () => values[draws++] ?? 0;
    return { rand, draws: () => draws };
  }

  describe("matchesBoundarySyllable", () => {
    it("fails a nucleus condition on a syllable with no nucleus", () => {
      expect(matchesBoundarySyllable({ nucleus: {} }, makeSyllable(["s"], [], ["t"]))).toBe(false);
      expect(matchesBoundarySyllable({ nucleus: {} }, closed)).toBe(true);
    });
  });

  describe("matchesAffixHost", () => {
    it("accepts any host when the affix has no condition", () => {
      expect(matchesAffixHost({}, openSchwa)).toBe(true);
      expect(matchesAffixHost({ hostCondition: [] }, undefined)).toBe(true);
    });

    it("accepts a host that meets any one condition", () => {
      const affix = latinate("al");
      expect(matchesAffixHost(affix, closed)).toBe(true);
      expect(matchesAffixHost(affix, openRhotic)).toBe(true);
      expect(matchesAffixHost(affix, openSchwa)).toBe(false);
      expect(matchesAffixHost(affix, undefined)).toBe(false);
    });
  });

  describe("resolvePlanForRoot", () => {
    it("returns the same plan and draws nothing when the host fits", () => {
      const al = latinate("al");
      const config = makeConfig({ suffixes: [al, native("ing")] });
      const plan = { template: "suffixed" as const, suffix: al };
      const rng = scriptedRng(0.5);
      const resolved = resolvePlanForRoot(config, plan, [closed], rng.rand);
      expect(resolved.plan).toBe(plan);
      expect(resolved.hostRedraws).toEqual([]);
      expect(resolved.syllableReduction).toBe(1);
      expect(rng.draws()).toBe(0);
    });

    it("takes the one fitting affix without a draw", () => {
      const al = latinate("al");
      const ing = native("ing");
      const config = makeConfig({ suffixes: [al, latinate("ous"), ing] });
      const plan = { template: "suffixed" as const, suffix: al };
      const rng = scriptedRng(0.5);
      const resolved = resolvePlanForRoot(config, plan, [openSchwa], rng.rand);
      expect(resolved.plan).toStrictEqual({ template: "suffixed", suffix: ing });
      expect(resolved.plan).not.toBe(plan);
      expect(plan.suffix).toBe(al);
      expect(resolved.hostRedraws).toEqual([
        { boundary: "root-suffix", planned: "al", selected: "ing", compatibleCount: 1, outcome: "redrawn" },
      ]);
      expect(rng.draws()).toBe(0);
    });

    it.each([
      { draw: 0.1, selected: "ing" },
      { draw: 0.9, selected: "ness" },
    ])("draws once by weight among fitting affixes (draw $draw)", ({ draw, selected }) => {
      const al = latinate("al", 1_000);
      const config = makeConfig({ suffixes: [al, native("ing", 20), native("ness", 80)] });
      const rng = scriptedRng(draw);
      const resolved = resolvePlanForRoot(config, { template: "suffixed", suffix: al }, [openSchwa], rng.rand);
      expect(resolved.plan.suffix!.written).toBe(selected);
      expect(resolved.hostRedraws).toEqual([
        { boundary: "root-suffix", planned: "al", selected, compatibleCount: 2, outcome: "redrawn" },
      ]);
      expect(rng.draws()).toBe(1);
    });

    it("leaves out fitting affixes with zero weight", () => {
      const al = latinate("al");
      const ness = native("ness");
      const config = makeConfig({ suffixes: [al, native("ing", 0), ness] });
      const rng = scriptedRng(0);
      const resolved = resolvePlanForRoot(config, { template: "suffixed", suffix: al }, [openSchwa], rng.rand);
      expect(resolved.plan.suffix).toBe(ness);
      expect(resolved.hostRedraws[0].compatibleCount).toBe(1);
      expect(rng.draws()).toBe(0);
    });

    it("keeps the planned affix and draws nothing when no affix fits", () => {
      const al = latinate("al");
      const config = makeConfig({ suffixes: [al, latinate("ous"), native("ing", 0)] });
      const plan = { template: "suffixed" as const, suffix: al };
      const rng = scriptedRng(0.5);
      const resolved = resolvePlanForRoot(config, plan, [openSchwa], rng.rand);
      expect(resolved.plan.suffix).toBe(al);
      expect(resolved.hostRedraws).toEqual([
        { boundary: "root-suffix", planned: "al", selected: "al", compatibleCount: 0, outcome: "fallback" },
      ]);
      expect(rng.draws()).toBe(0);
    });

    it("checks the prefix against the first root syllable and the suffix against the last", () => {
      const stressedOnly: Affix = { ...simplePrefix, written: "un", hostCondition: [{ stress: ["primary"] }] };
      const re: Affix = { ...simplePrefix, written: "re" };
      const dis: Affix = { ...simplePrefix, written: "dis" };
      const al = latinate("al");
      const ing = native("ing");
      const config = makeConfig({ prefixes: [stressedOnly, re, dis], suffixes: [al, ing] });
      const plan = { template: "both" as const, prefix: stressedOnly, suffix: al };
      const rng = scriptedRng(0.75);
      const resolved = resolvePlanForRoot(config, plan, [makeSyllable(["b"], ["æ"], []), closed], rng.rand);
      expect(resolved.hostRedraws).toEqual([
        { boundary: "prefix-root", planned: "un", selected: "dis", compatibleCount: 2, outcome: "redrawn" },
      ]);
      expect(resolved.plan).toEqual({ template: "both", prefix: dis, suffix: al });
      expect(resolved.syllableReduction).toBe(2);
      expect(rng.draws()).toBe(1);

      const both = resolvePlanForRoot(config, plan, [makeSyllable(["b"], ["æ"], [], "ˈ"), openSchwa], scriptedRng().rand);
      expect(both.hostRedraws).toEqual([
        { boundary: "root-suffix", planned: "al", selected: "ing", compatibleCount: 1, outcome: "redrawn" },
      ]);
      expect(both.plan).toEqual({ template: "both", prefix: stressedOnly, suffix: ing });
    });
  });
});
