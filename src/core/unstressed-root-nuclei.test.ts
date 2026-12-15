import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord, type LanguageConfig } from "../index.js";
import { findExample } from "../test-support/find-example.js";
import type { Word } from "../types.js";

const stageName = "alternateUnstressedRootNuclei";
const alternationStage = (word: Word) => word.trace?.stages.find(stage => stage.name === stageName);

describe("unstressed lexical root edges", () => {
  it("uses the new nucleus for the base spelling and preserves its consonants", () => {
    const generator = createGenerator({
      ...englishConfig,
      unstressedRootNuclei: {
        initial: [{ source: "æ", target: "ɪ", probability: 100 }],
        final: [{ source: "ɔ", target: "ə", probability: 100 }],
      },
    });
    const { word } = findExample(
      word => word.trace?.repairs.some(repair => repair.rule === "alternateUnstressedRootNucleus") ?? false,
      { property: "an alternate unstressed nucleus", limit: 120, options: { morphology: false }, generator },
    );
    const stage = alternationStage(word)!;
    const index = stage.after.findIndex((syllable, i) => syllable.nucleus[0] !== stage.before[i].nucleus[0]);
    const before = stage.before[index];
    const after = stage.after[index];
    expect(before.stress).toBeUndefined();
    expect(after.onset).toEqual(before.onset);
    expect(after.coda).toEqual(before.coda);
    expect(after.nucleus[0]).toMatch(/^[əɪ]$/);
    const spelling = word.trace!.graphemeSelections.filter(choice =>
      choice.syllableIndex === index && choice.position === "nucleus",
    );
    expect(spelling.map(choice => choice.phoneme)).toEqual(after.nucleus);
    expect(word.lexical!.root[index].nucleus.map(phone => phone.sound)).toEqual(after.nucleus);
  });

  it("leaves an eligible final vowel alone when a suffix attaches", () => {
    const generator = createGenerator({
      ...englishConfig,
      unstressedRootNuclei: {
        initial: [],
        final: [{ source: "ɚ", target: "ə", probability: 100 }],
      },
    });
    const { word } = findExample(word => {
      const stage = alternationStage(word);
      const last = stage?.before.at(-1);
      const prior = stage?.before.at(-2);
      return !!word.trace?.morphology?.suffix && !!last && !last.stress && last.nucleus[0] === "ɚ"
        && prior?.nucleus[0] !== "ə" && last.coda.length === 0;
    }, { property: "a suffix joined to an unstressed open rhotic root syllable", limit: 1_000, generator });
    expect(alternationStage(word)?.after.at(-1)?.nucleus).toEqual(["ɚ"]);
  });

  it.each([
    { rootEngine: "legacy-weighted", source: "əʊ" },
    { rootEngine: "joint-rime-onset", source: "ɔ" },
  ])("preserves /$source/ before coda r in an unstressed $rootEngine rime", ({ rootEngine, source }) => {
    const generator = createGenerator({
      ...englishConfig,
      rootEngine,
      unstressedRootNuclei: {
        initial: [],
        final: [{ source, target: "ə", probability: 100 }],
        preserveCodaInitials: ["r"],
      },
    });
    const { word } = findExample(word => {
      const stage = alternationStage(word);
      const last = stage?.before.at(-1);
      return !!last && !last.stress && last.nucleus[0] === source && last.coda[0] === "r"
        && stage?.before.at(-2)?.nucleus[0] !== "ə";
    }, { property: `unstressed /${source}/ before coda r`, options: { morphology: false }, limit: 2_000, generator });
    expect(alternationStage(word)?.after.at(-1)?.nucleus).toEqual([source]);
  });
});

describe("final vowel choice by complete coda", () => {
  const policy = englishConfig.unstressedRootNuclei!;
  const control = createGenerator({
    ...englishConfig, unstressedRootNuclei: { ...policy, finalByCoda: [] },
  });

  it.each([
    [[], "ə", "i:"],
    [["v"], "i:", "ɪ"],
    [["l", "d"], "i:", "ə"],
    [["n"], "i:", "ə"],
    [["s", "t"], "i:", "ɪ"],
  ] as const)("chooses the lexical vowel before spelling for coda %j after /%s/", (coda, source, target) => {
    const { seed, word } = findExample(word => {
      const stage = alternationStage(word);
      const last = stage?.before.at(-1);
      return !!last && last.nucleus[0] === source && last.coda.join(" ") === coda.join(" ")
        && stage?.after.at(-1)?.nucleus[0] !== source;
    }, { property: `a changed final /${source}/ before coda ${JSON.stringify(coda)}`, limit: 20_000 });
    const stage = alternationStage(word)!;
    const before = stage.before.at(-1)!;
    expect(before.stress).toBeUndefined();
    expect(stage.after.at(-1)).toEqual({ ...before, nucleus: [target] });
    expect(word.lexical!.root.at(-1)!.nucleus[0].sound).toBe(target);
    expect(word.trace!.graphemeSelections.filter(unit => unit.position === "nucleus").at(-1)?.phoneme).toBe(target);
    const plain = { ...word };
    delete plain.trace;
    expect(plain).toEqual(generateWord({ seed }));
  });

  it("protects the unstressed /fi:ld/ rime even with an otherwise certain change", () => {
    const generator = createGenerator({
      ...englishConfig,
      unstressedRootNuclei: {
        ...policy,
        finalByCoda: [{ source: "i:", target: "ə", probability: 100, coda: ["l", "d"], preserveAfter: ["f"] }],
      },
    });
    const word = generator.generateWord({ seed: 978056230, trace: true });
    expect(word.written.clean).toBe("perfield");
    expect(alternationStage(word)!.after.at(-1)).toMatchObject({ onset: ["f"], nucleus: ["i:"], coda: ["l", "d"] });
  });

  it("moves unstressed /i:/ toward open finals and away from closed finals", () => {
    function measure(generator: ReturnType<typeof createGenerator>) {
      const counts = { open: 0, closed: 0 };
      for (let seed = 0; seed < 3000; seed++) {
        const root = generator.generateWord({ seed }).lexical!.root;
        const last = root.at(-1)!;
        if (root.length > 1 && !last.stress && last.nucleus[0].sound === "i:") {
          counts[last.coda.length ? "closed" : "open"]++;
        }
      }
      return counts;
    }
    const before = measure(control);
    const after = measure(createGenerator(englishConfig));
    expect(after.open).toBeGreaterThan(before.open);
    expect(after.closed).toBeLessThan(before.closed);
  });

  it.each([
    { coda: "v" }, { coda: [""] }, { target: "i:" }, { probability: 101 },
    { beforeNeutralSuffix: 1 }, { preserveAfter: "f" },
  ])("rejects malformed final vowel choices %o", change => {
    const rule = { source: "i:", target: "ɪ", probability: 50, coda: ["v"], ...change };
    expect(() => createGenerator({
      ...englishConfig, unstressedRootNuclei: { ...policy, finalByCoda: [rule] },
    } as LanguageConfig)).toThrow(/finalByCoda/);
  });
});
