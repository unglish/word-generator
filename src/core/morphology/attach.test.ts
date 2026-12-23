import { describe, it, expect } from "vitest";
import { planMorphology, applyMorphology, resolvePlanForRoot } from "./index.js";
import {
  applyBoundaryTransforms,
  applyBoundaryTransformsDetailed,
  matchesAffixHost,
  matchesBoundarySyllable,
  matchesPhonologicalCondition,
  prepareMorphology,
  resolveAllomorph,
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
} from "../../config/language.js";
import { englishConfig } from "../../config/english.js";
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
        stress: englishConfig.pronunciation.stress,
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

  describe("attachment templates", () => {
    it("applies suffixed, prefixed, both, and bare templates", () => {
      const rt = makeRuntime();
      const root = () => makeContext([makeSyllable(["b", "l"], ["ɔ"], ["r", "k"])], "blork");
      const suffixed = root();
      applyMorphology(rt, suffixed, { template: "suffixed", suffix: simpleSuffix });
      expect(suffixed.word.written.clean).toBe("blorking");
      const prefixed = root();
      applyMorphology(rt, prefixed, { template: "prefixed", prefix: simplePrefix });
      expect(prefixed.word.written.clean).toBe("unblork");
      const both = root();
      applyMorphology(rt, both, { template: "both", prefix: simplePrefix, suffix: simpleSuffix });
      expect(both.word.written.clean).toBe("unblorking");
      const bare = root();
      applyMorphology(rt, bare, { template: "bare" });
      expect(bare.word.written.clean).toBe("blork");
    });

    it("adjusts syllableReduction for suffixed and both templates", () => {
      const rand = createSeededRng(42);
      expect(planMorphology(makeConfig({ suffixes: [{ ...simpleSuffix, syllableCount: 2 }] }), rand).syllableReduction).toBe(2);
      expect(planMorphology(makeConfig({ templateWeights: { bare: 0, suffixed: 0, prefixed: 0, both: 100 } }), rand).syllableReduction).toBe(2);
    });
  });

  describe("allomorph selection", () => {
    it("selects -ed after voiceless, voiced, and alveolar stop codas", () => {
      const rt = makeRuntime();
      const voiceless = makeContext([makeSyllable(["b"], ["ɔ"], ["k"])], "bock");
      applyMorphology(rt, voiceless, { template: "suffixed", suffix: edSuffix });
      expect(voiceless.word.syllables.at(-1)!.coda.at(-1)?.sound).toBe("t");
      expect(voiceless.word.written.clean).toBe("bocked");

      const voiced = makeContext([makeSyllable(["t"], ["æ"], ["b"])], "tab");
      applyMorphology(rt, voiced, { template: "suffixed", suffix: edSuffix });
      expect(voiced.word.syllables.at(-1)!.coda.at(-1)?.sound).toBe("d");

      const alveolar = makeContext([makeSyllable(["b"], ["æ"], ["t"])], "bat");
      applyMorphology(rt, alveolar, { template: "suffixed", suffix: edSuffix });
      expect(alveolar.word.written.clean).toBe("batted");
      expect(alveolar.word.syllables.length).toBe(2);
    });

    it("selects -s after sibilants, affricates, consonant+y, and vowel+y", () => {
      const rt = makeRuntime();
      const bus = makeContext([makeSyllable(["b"], ["ʌ"], ["s"])], "bus");
      applyMorphology(rt, bus, { template: "suffixed", suffix: sSuffix });
      expect(bus.word.written.clean).toBe("buses");

      const botch = makeContext([makeSyllable(["b"], ["ɔ"], ["tʃ"])], "botch");
      applyMorphology(rt, botch, { template: "suffixed", suffix: sSuffix });
      expect(botch.word.written.clean).toBe("botches");

      const yToIEs: BoundaryTransform = { name: "y-to-i", match: /([^aeiou])y$/i, replace: "$1i", affixWritten: "es" };
      const cry = makeContext([makeSyllable(["k", "r"], ["aɪ"], [])], "cry");
      const result = applyMorphology(rt, cry, { template: "suffixed", suffix: { ...sSuffix, boundaryTransforms: [yToIEs] } });
      expect(cry.word.written.clean).toBe("cries");
      expect(result.parts).toEqual([{ role: "root", text: "cri" }, { role: "suffix", text: "es" }]);
      expect(result.suffix?.resolved).toMatchObject({ written: "es", phonemes: ["z"], syllableCount: 0 });
      expect(cry.word.syllables.length).toBe(1);

      const play = makeContext([makeSyllable(["p", "l"], ["eɪ"], [])], "play");
      applyMorphology(rt, play, { template: "suffixed", suffix: { ...sSuffix, boundaryTransforms: [yToIEs] } });
      expect(play.word.written.clean).toBe("plays");
    });

    it("handles y-to-i on -ed/-ing and in- before bilabial", () => {
      const rt = makeRuntime();
      const cryEd = makeContext([makeSyllable(["k", "r"], ["aɪ"], [])], "cry");
      applyMorphology(rt, cryEd, { template: "suffixed", suffix: { ...edSuffix, boundaryTransforms: [Y_TO_I, ...BT_E_DOUBLE] } });
      expect(cryEd.word.written.clean).toBe("cried");

      const cryIng = makeContext([makeSyllable(["k", "r"], ["aɪ"], [])], "cry");
      applyMorphology(rt, cryIng, { template: "suffixed", suffix: simpleSuffix });
      expect(cryIng.word.written.clean).toBe("crying");

      const bol = makeContext([makeSyllable(["b"], ["ɔ"], ["l"])], "bol");
      applyMorphology(rt, bol, { template: "prefixed", prefix: inPrefix });
      expect(bol.word.written.clean).toBe("imbol");
    });
  });

  describe("boundary rules", () => {
    it("applies suffix and prefix boundary transforms", () => {
      const rt = makeRuntime();
      const ness: Affix = { ...simpleSuffix, written: "ness", phonemes: ["n", "ə", "s"], syllables: [{ onset: ["n"], nucleus: ["ə"], coda: ["s"] }], boundaryTransforms: BT_Y };
      const happy = makeContext([makeSyllable(["h"], ["æ"], []), makeSyllable(["p"], ["i:"], [])], "happy");
      applyMorphology(rt, happy, { template: "suffixed", suffix: ness });
      expect(happy.word.written.clean).toBe("happiness");

      const pre: Affix = { ...simplePrefix, written: "pre", phonemes: ["p", "r", "i:"], syllables: [{ onset: ["p", "r"], nucleus: ["i:"], coda: [] }], boundaryTransforms: [{ name: "drop-initial-a", match: /^a/i, replace: "" }] };
      const ack = makeContext([makeSyllable([], ["æ"], ["k"])], "ack");
      applyMorphology(rt, ack, { template: "prefixed", prefix: pre });
      expect(ack.word.written.clean).toBe("preck");

      const dine = makeContext([makeSyllable(["d"], ["aɪ"], ["n"])], "dine");
      applyMorphology(rt, dine, { template: "suffixed", suffix: simpleSuffix });
      expect(dine.word.written.clean).toBe("dining");
    });
  });

  describe("stress effects", () => {
    it("attract-preceding shifts primary stress", () => {
      const rt = makeRuntime();
      const ctx = makeContext([makeSyllable(["b"], ["ɔ"], [], "ˈ"), makeSyllable(["l"], ["ɪ"], [])], "boli");
      applyMorphology(rt, ctx, { template: "suffixed", suffix: tionSuffix });
      expect(ctx.word.syllables[1].stress).toBe("ˈ");
      expect(ctx.word.syllables[0].stress).toBe("ˌ");
    });

    describe("skipLightSyllable", () => {
      const alSuffix: Affix = {
        ...tionSuffix, written: "al", phonemes: ["ə", "l"], syllables: [{ onset: [], nucleus: ["ə"], coda: ["l"] }],
        skipLightSyllable: { longVowels: ["aɪ"], rhoticVowels: ["ɚ"] },
      };
      const light = (stress?: Syllable["stress"]) => makeSyllable(["s"], ["ə"], ["n"], stress);
      const stressAfterAl = (root: ReturnType<typeof makeSyllable>[], prefix?: Affix) => {
        const ctx = makeContext(root, "root");
        const keepHiatus = { ...englishConfig.morphology!, morphophonemicPolicy: undefined };
        applyMorphology(makeRuntime(allPhonemes, keepHiatus), ctx, prefix
          ? { template: "both", prefix, suffix: alSuffix }
          : { template: "suffixed", suffix: alSuffix });
        return ctx.word.syllables.map((syllable) => syllable.stress ?? "-").join("");
      };
      const open = (stress?: Syllable["stress"]) => makeSyllable(["p"], ["ɪ"], [], stress);

      it.each([
        ["a light syllable (personal)", light(), "ˈ--"],
        ["a light syllable with secondary stress", light("ˌ"), "ˈ--"],
        ["a closed syllable (parental)", makeSyllable(["r"], ["ɛ"], ["n", "t"]), "ˌˈ-"],
        ["a long vowel (primeval)", makeSyllable(["m"], ["aɪ"], ["v"]), "ˌˈ-"],
        ["er and a consonant (external)", makeSyllable(["t"], ["ɚ"], ["n"]), "ˌˈ-"],
        ["er alone (general)", makeSyllable(["n"], ["ɚ"], []), "ˈ--"],
      ])("reads %s", (_, last, expected) => {
        expect(stressAfterAl([open("ˈ"), last])).toBe(expected);
      });

      it("keeps the root's own final stress (referral)", () => {
        expect(stressAfterAl([open(), light("ˈ")])).toBe("-ˈ-");
      });

      it("leaves no stress in the root beside the new main stress", () => {
        expect(stressAfterAl([open("ˈ"), open(), light("ˌ")])).toBe("-ˈ--");
        expect(stressAfterAl([open("ˈ"), open(), open(), light("ˌ")])).toBe("ˌ-ˈ--");
      });

      it("never moves stress onto a prefix", () => {
        expect(stressAfterAl([light("ˈ")], simplePrefix)).toBe("ˌˈ-");
        expect(stressAfterAl([open("ˈ"), light()], simplePrefix)).toBe("ˌˈ--");
      });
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

  describe("pullDistantStress", () => {
    const pulling: Affix = { ...arySuffix, pullDistantStress: { beyond: 2, weight: { longVowels: ["aɪ"] } } };
    const open = (stress?: Syllable["stress"]) => makeSyllable(["p"], ["ɪ"], [], stress);
    const light = (stress?: Syllable["stress"]) => makeSyllable(["n"], ["ə"], ["t"], stress);
    const heavy = (stress?: Syllable["stress"]) => makeSyllable(["m"], ["ɛ"], ["n", "t"], stress);
    const attach = (root: Syllable[], prefix?: Affix) => {
      const ctx = makeContext(root, "root");
      const result = applyMorphology(makeRuntime(), ctx, prefix
        ? { template: "both", prefix, suffix: pulling }
        : { template: "suffixed", suffix: pulling });
      return {
        stress: ctx.word.syllables.map((syllable) => syllable.stress ?? "-").join(""),
        ending: suffixSounds(ctx.word.syllables)[0].sounds.join(""),
        form: result.suffix?.allomorphIndex,
      };
    };

    it.each([
      ["keeps stress two syllables back on a heavy ending (momentary)", [open("ˈ"), heavy()], "ˈ-ˌ-", "ɛr", null],
      ["keeps the root's final stress (binary)", [open(), light("ˈ")], "-ˈ--", "ɚ", 0],
      ["moves stress from three back to a heavy syllable (documentary)", [open("ˈ"), open(), heavy()], "ˌ-ˈ--", "ɚ", 0],
      ["passes over a light syllable (hereditary)", [open("ˈ"), open(), light()], "-ˈ-ˌ-", "ɛr", null],
      ["restores the full ending when the last syllable loses its stress", [open("ˈ"), open(), light("ˌ")], "-ˈ-ˌ-", "ɛr", null],
    ] as const)("%s", (_, root, stress, ending, form) => {
      expect(attach([...root])).toEqual({ stress, ending, form });
    });

    it("counts from a stressed prefix but lands in the root", () => {
      const over: Affix = { ...simplePrefix, stressEffect: "primary" };
      expect(attach([open(), light()], over).stress).toBe("ˌˈ-ˌ-");
    });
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

describe("applyBoundaryTransforms", () => {
  it("replays sticky matches and lets an unchanged match block a later transform", () => {
    const transforms: BoundaryTransform[] = [
      { name: "rewrite", match: /^./y, replace: "z" },
      { name: "keep", match: /e$/, replace: "e" },
      { name: "drop", match: /e$/, replace: "", blockedBy: ["keep"] },
    ];
    for (let i = 0; i < 2; i++) {
      expect(applyBoundaryTransformsDetailed("mage", transforms)).toEqual({
        written: "zage", fired: ["rewrite", "keep"],
      });
    }
  });

  it("applies y-to-i, drop-silent-e, double-consonant, and blockedBy in order", () => {
    expect(applyBoundaryTransforms("happy", BT_ALL)).toBe("happi");
    expect(applyBoundaryTransforms("play", [Y_TO_I])).toBe("play");
    expect(applyBoundaryTransforms("bake", BT_ALL)).toBe("bak");
    expect(applyBoundaryTransforms("dine", [DROP_SILENT_E, DOUBLE_CONSONANT])).toBe("din");
    expect(applyBoundaryTransforms("stop", BT_ALL)).toBe("stopp");
    expect(applyBoundaryTransforms("boat", [DOUBLE_CONSONANT])).toBe("boat");
    expect(applyBoundaryTransforms("lov", [DOUBLE_CONSONANT])).toBe("lov");
  });

  it("overrides affix spelling and matches subsequent affixMatch conditions", () => {
    const affixMatch = /^e/g;
    affixMatch.lastIndex = 1;
    Object.freeze(affixMatch);
    const transforms: BoundaryTransform[] = [
      { ...Y_TO_I, affixWritten: "es" },
      { name: "second-rewrite", match: /i$/, replace: "ie", affixMatch },
    ];
    expect(applyBoundaryTransformsDetailed("cry", transforms, undefined, "s")).toEqual({
      written: "crie", affixWritten: "es", fired: ["y-to-i", "second-rewrite"],
    });
    expect(affixMatch.lastIndex).toBe(1);
  });
});

describe("matchesPhonologicalCondition", () => {
  it.each([
    [{ position: "preceding", voiced: false }, "p", false, true],
    [{ position: "preceding", voiced: false }, "b", false, false],
    [{ position: "preceding", voiced: false }, "p", true, false],
    [{ position: "preceding", voiced: true }, "b", false, true],
    [{ position: "preceding", manner: ["sibilant", "affricate"] }, "s", false, true],
    [{ position: "preceding", manner: ["sibilant", "affricate"] }, "tʃ", false, true],
    [{ position: "preceding", manner: ["stop"], place: ["alveolar"] }, "t", false, true],
    [{ position: "following", place: ["bilabial"] }, "b", true, true],
    [{ position: "following", place: ["bilabial"] }, "b", false, false],
    [{ position: "preceding", sounds: ["aɪ"] }, "aɪ", false, true],
    [{ position: "preceding", sounds: ["aɪ"] }, "ɪ", false, false],
  ] as [PhonologicalCondition, string, boolean, boolean][])(
    "matches %j against /%s/ (isPrefix=%s) -> %s",
    (cond, sound, isPrefix, expected) => {
      expect(matchesPhonologicalCondition(cond, findPhoneme(sound), isPrefix)).toBe(expected);
    },
  );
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

  describe("live rule array updates", () => {
    it("reflects in-place mutations to blockedBy, allomorphs, and morphophonemicRules", () => {
      const transforms: BoundaryTransform[] = [
        { name: "first", match: /e$/, replace: "e" },
        { name: "second", match: /e$/, replace: "x" },
      ];
      expect(applyBoundaryTransformsDetailed("make", transforms).written).toBe("makx");
      transforms[1].blockedBy = ["first"];
      expect(applyBoundaryTransformsDetailed("make", transforms)).toEqual({
        written: "make",
        affixWritten: undefined,
        fired: ["first"],
      });

      const prefix: Affix = {
        ...simplePrefix,
        written: "in",
        allomorphs: [
          {
            phonologicalCondition: { position: "following", voiced: false },
            phonemes: ["ɪ", "n"],
            syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["n"] }],
            syllableCount: 1,
            written: "in",
          },
        ],
      };
      const bilabialStop = findPhoneme("p");
      expect(resolveAllomorph(prefix, bilabialStop, undefined, true).resolved.written).toBe("in");
      prefix.allomorphs!.push({
        phonologicalCondition: { position: "following", place: ["bilabial"] },
        phonemes: ["ɪ", "m"],
        syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["m"] }],
        syllableCount: 1,
        written: "im",
      });
      expect(resolveAllomorph(prefix, bilabialStop, undefined, true).resolved.written).toBe("im");

      const suffix: Affix = {
        ...simpleSuffix,
        written: "ing",
        morphophonemicRules: [
          { name: "low-prio", priority: 20, replaceSound: "t" },
        ],
      };
      const runtime = makeRuntime(allPhonemes, makeConfig({ suffixes: [suffix] }));
      const plan = { template: "suffixed" as const, suffix };
      const first = prepareMorphology(runtime, makeContext([makeSyllable(["b"], ["æ"], ["p"], "ˈ")], "bap"), plan);
      expect(first.rules.map((r) => `${r.rule.name}:${r.event.soundBefore}->${r.event.soundAfter}`)).toEqual(["low-prio:p->t"]);
      suffix.morphophonemicRules!.push({ name: "high-prio", priority: 10, replaceSound: "k" });
      const second = prepareMorphology(runtime, makeContext([makeSyllable(["b"], ["æ"], ["p"], "ˈ")], "bap"), plan);
      expect(second.rules.map((r) => `${r.rule.name}:${r.event.soundBefore}->${r.event.soundAfter}`)).toEqual([
        "high-prio:p->k",
        "low-prio:k->t",
      ]);
    });
  });
});
