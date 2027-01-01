import { describe, it, expect } from "vitest";
import { englishConfig } from "../../config/english.js";
import type {
  Affix,
  MorphophonemicRule,
  MorphologyConfig,
} from "../../config/language.js";
import type { WordGenerationContext } from "../../types.js";
import { buildRuntime, createGenerator } from "../generate.js";
import { TraceCollector } from "../trace.js";
import { cloneSyllables } from "../lexical.js";
import { expectSameWordsAndDraws } from "../../test-support/expect-same-draws.js";
import { prepareMorphology, writeMorphology } from "./attach.js";

function fixture(coda: string[], rules: MorphophonemicRule[], guarded = true) {
  const config = structuredClone(englishConfig);
  config.morphology!.morphophonemicPolicy = {
    preserveClusterLegality: guarded,
  };
  const suffix: Affix = {
    type: "suffix",
    written: "x",
    phonemes: [],
    syllableCount: 0,
    frequency: 1,
    stressEffect: "none",
    morphophonemicRules: rules,
  };
  config.morphology!.suffixes = [suffix];
  const runtime = buildRuntime(config);
  const syllables = [
    {
      onset: [],
      nucleus: [runtime.phonemeBySound.get("aʊ")!],
      coda: coda.map((sound) => runtime.phonemeBySound.get(sound)!),
    },
  ];
  const trace = new TraceCollector();
  trace.morphologyTrace = {
    template: "suffixed",
    suffix: "x",
    syllableReduction: 0,
  };
  let draws = 0;
  const context: WordGenerationContext = {
    word: {
      syllables,
      written: { clean: "ask", hyphenated: "ask" },
      pronunciation: "",
    },
    trace,
    syllableCount: 1,
    currSyllableIndex: 0,
    rand: () => {
      draws++;
      return 0.5;
    },
  };
  const root = cloneSyllables(syllables);
  const prepared = prepareMorphology(runtime, context, {
    template: "suffixed",
    suffix,
  })!;
  return { config, runtime, context, prepared, root, draws: () => draws };
}

const softening: MorphophonemicRule = {
  name: "soften",
  replaceSound: "s",
  writtenMatch: /k$/,
  writtenReplace: "s",
};

function withRewrite(writtenMatch: RegExp, writtenReplace: string) {
  const ly = englishConfig.morphology!.suffixes.find((suffix) => suffix.written === "ly")!;
  return createGenerator({
    ...englishConfig,
    morphology: {
      enabled: true,
      prefixes: [],
      suffixes: [{ ...ly, frequency: 1, morphophonemicRules: [{ name: "rewrite", writtenMatch, writtenReplace }] }],
      templateWeights: { bare: 0, prefixed: 0, suffixed: 1, both: 0 },
    },
  });
}

describe("atomic morphophonemic legality", () => {
  it("applies a sticky rewrite once without changing the next seeded call", () => {
    const generator = withRewrite(/^./y, "z");
    const options = { seed: 0, syllableCount: 1 };
    const word = generator.generateWord({ ...options, trace: true });
    expect(word.written.clean).toBe("zeshly");
    expect(word.trace!.morphology!.alternations).toEqual([{
      rule: "rewrite", affix: "ly", boundary: "root-suffix", writtenBefore: "mesh", writtenAfter: "zesh",
    }]);
    expect(generator.generateWord(options).written).toEqual(word.written);
  });

  it("omits a matching rewrite that leaves the spelling unchanged", () => {
    const word = withRewrite(/[csz]$/, "s").generateWord({ seed: 5, syllableCount: 1, trace: true });
    expect(word.written.clean).toBe("cussly");
    expect(word.trace!.morphology!.alternations ?? []).toEqual([]);
  });

  it("retains a sound change when its spelling rewrite is a no-op", () => {
    const { context, prepared, root } = fixture(["k"], [{ ...softening, writtenReplace: "k" }]);
    writeMorphology(context, prepared, root);
    expect(context.trace!.morphologyTrace!.alternations).toEqual([{
      rule: "soften", affix: "x", boundary: "root-suffix", soundBefore: "k", soundAfter: "s",
    }]);
  });

  it("rejects a malformed policy at public generator construction", () => {
    const config = structuredClone(englishConfig);
    config.morphology!.morphophonemicPolicy = {
      preserveClusterLegality: "false",
    } as unknown as MorphologyConfig["morphophonemicPolicy"];
    expect(() => createGenerator(config)).toThrow(/must be boolean/);
  });

  it("preserves complete public output, trace and stage draws when the policy is omitted or false", () => {
    const omitted = structuredClone(englishConfig);
    const disabled = structuredClone(englishConfig);
    delete omitted.morphology!.morphophonemicPolicy;
    disabled.morphology!.morphophonemicPolicy = {
      preserveClusterLegality: false,
    };
    const a = createGenerator(omitted);
    const b = createGenerator(disabled);
    for (let seed = 20261004; seed < 20261004 + 50; seed++) {
      expectSameWordsAndDraws(() => a.generateWord({ seed, trace: true }), () => b.generateWord({ seed, trace: true }), `seed ${seed}`);
    }
  });

  it("records unmatched conditions independently of legality rejection", () => {
    const { prepared } = fixture(
      ["k"],
      [
        {
          ...softening,
          phonologicalCondition: { position: "preceding", sounds: ["g"] },
        },
      ],
    );
    expect(prepared.evaluations![0].outcome).toBe("condition-not-matched");
    expect(prepared.evaluations![0].guard).toBeUndefined();
    expect(prepared.rules).toEqual([]);
  });

  it("rejects the sound and written half together without draws for /sk/→/ss/", () => {
    const { context, prepared, root, draws } = fixture(["s", "k"], [softening]);
    expect(context.word.syllables[0].coda.map((p) => p.sound)).toEqual([
      "s",
      "k",
    ]);
    expect(prepared.rules).toEqual([]);
    expect(prepared.evaluations![0].outcome).toBe("rejected");
    expect(
      prepared.evaluations![0].guard!.rejections.some(
        (row) => row.reason === "repetition",
      ),
    ).toBe(true);
    expect(prepared.evaluations![0].guard!.syllableBefore.coda).toEqual([
      "s",
      "k",
    ]);
    expect(prepared.evaluations![0].guard!.syllableProposed.coda).toEqual([
      "s",
      "s",
    ]);
    const written = writeMorphology(context, prepared, root);
    expect(written.parts.find((part) => part.role === "root")!.text).toBe(
      "ask",
    );
    expect(draws()).toBe(0);
  });

  it("accepts ordinary single-coda softening", () => {
    const { context, prepared, root, draws } = fixture(["k"], [softening]);
    expect(context.word.syllables[0].coda.map((p) => p.sound)).toEqual(["s"]);
    expect(prepared.evaluations![0].outcome).toBe("accepted");
    expect(
      writeMorphology(context, prepared, root).parts.find(
        (part) => part.role === "root",
      )!.text,
    ).toBe("ass");
    expect(draws()).toBe(0);
  });

  it("orders later conditions against the last accepted root state", () => {
    const { context, prepared } = fixture(
      ["s", "k"],
      [
        { ...softening, priority: 1 },
        { name: "stop-after-rejection", replaceSound: "t", priority: 2 },
        { ...softening, name: "soften-after-acceptance", priority: 3 },
      ],
    );
    expect(
      prepared.evaluations!.map((row) => [row.soundBefore, row.outcome]),
    ).toEqual([
      ["k", "rejected"],
      ["k", "accepted"],
      ["t", "rejected"],
    ]);
    expect(context.word.syllables[0].coda.map((p) => p.sound)).toEqual([
      "s",
      "t",
    ]);
    expect(prepared.rules.map((row) => row.rule.name)).toEqual([
      "stop-after-rejection",
    ]);
  });

  it("distinguishes identity and written-only proposals", () => {
    const { context, prepared, root } = fixture(
      ["k"],
      [
        {
          name: "identity",
          replaceSound: "k",
          writtenMatch: /k$/,
          writtenReplace: "z",
        },
        { name: "written", writtenMatch: /z$/, writtenReplace: "v" },
      ],
    );
    expect(prepared.evaluations!.map((row) => row.outcome)).toEqual([
      "identity",
      "written-only",
    ]);
    expect(
      writeMorphology(context, prepared, root).parts.find(
        (part) => part.role === "root",
      )!.text,
    ).toBe("asv");
  });

  it("keeps the legacy omitted/disabled policy permissive", () => {
    const { context, prepared, root } = fixture(["s", "k"], [softening], false);
    expect(context.word.syllables[0].coda.map((p) => p.sound)).toEqual([
      "s",
      "s",
    ]);
    expect(prepared.evaluations).toBeUndefined();
    expect(
      writeMorphology(context, prepared, root).parts.find(
        (part) => part.role === "root",
      )!.text,
    ).toBe("ass");
  });

  it("gives the same words and stage draws with tracing on or off, whatever happens where an affix joins", () => {
    // Default words seldom show these events, so give each a prefix and one of five suffixes that do.
    const { suffixes, ...morphology } = englishConfig.morphology!;
    const generator = createGenerator({
      ...englishConfig,
      morphology: {
        ...morphology,
        fittedSuffixes: undefined,
        suffixes: suffixes.filter(({ written }) => ["ity", "al", "ize", "ing", "s"].includes(written)).map((suffix) => ({ ...suffix, frequency: 1 })),
        templateWeights: { bare: 0, prefixed: 0, suffixed: 0, both: 1 },
      },
    });
    const seen = new Set<string>();
    for (let seed = 0; seed < 150; seed++) {
      const [{ trace }] = expectSameWordsAndDraws(() => generator.generateWord({ seed, trace: true }), () => generator.generateWord({ seed }), `seed ${seed}`);
      if (trace!.morphology!.alternations) seen.add("sound change");
      if (trace!.morphology!.hostRedraws) seen.add("suffix redrawn");
      if (trace!.morphology!.secondSuffix) seen.add("second suffix");
      if (trace!.repairs.some(({ rule }) => rule === "repairAffixBoundaryNucleus")) seen.add("vowel repaired");
      if (trace!.structural.some(({ event }) => event === "morphHiatusDecision")) seen.add("two vowels meet");
    }
    expect([...seen].sort()).toEqual(["second suffix", "sound change", "suffix redrawn", "two vowels meet", "vowel repaired"]);
  });

  it("blocks ity-velar-softening on /sk/ roots under English policy", () => {
    const config = structuredClone(englishConfig);
    const ity = config.morphology!.suffixes.find((s) => s.written === "ity")!;
    const runtime = buildRuntime(config);
    const syllables = [
      {
        onset: [runtime.phonemeBySound.get("b")!],
        nucleus: [runtime.phonemeBySound.get("æ")!],
        coda: [
          runtime.phonemeBySound.get("s")!,
          runtime.phonemeBySound.get("k")!,
        ],
      },
    ];
    const context: WordGenerationContext = {
      word: {
        syllables,
        written: { clean: "bask", hyphenated: "bask" },
        pronunciation: "",
      },
      syllableCount: 1,
      currSyllableIndex: 0,
      rand: () => 0.5,
    };
    const root = cloneSyllables(syllables);
    const prepared = prepareMorphology(
      runtime,
      context,
      { template: "suffixed", suffix: ity },
    )!;
    const rejected = prepared.evaluations!.find(
      (row) => row.rule === "ity-velar-softening",
    )!;
    expect(rejected.outcome).toBe("rejected");
    expect(rejected.guard!.syllableBefore.coda).toEqual(["s", "k"]);
    expect(rejected.guard!.syllableProposed.coda).toEqual(["s", "s"]);
    expect(context.word.syllables[0].coda.map((p) => p.sound)).toEqual([
      "s",
      "k",
    ]);
    expect(
      prepared.rules.some((row) => row.rule.name === "ity-velar-softening"),
    ).toBe(false);
    writeMorphology(context, prepared, root);
    expect(context.word.written.clean).toBe("baskity");
    expect(
      context.word.syllables.flatMap((s) =>
        [...s.onset, ...s.nucleus, ...s.coda].map((p) => p.sound),
      ),
    ).toEqual(["b", "æ", "s", "k", "ɪ", "t", "i:"]);
  });
});
