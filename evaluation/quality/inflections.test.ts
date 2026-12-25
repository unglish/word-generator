import { describe, expect, it } from "vitest";
import { createGenerator, createSeededRng, englishConfig, type WordTrace } from "../../src/index.js";
import { generateWord, inflectionMorphology as morphology } from "./rare-endings.js";
import { targetProbability } from "../../src/core/morphology/inflections.js";
import { findExample } from "../../src/test-support/find-example.js";
import { expectSameWordsAndDraws } from "../../src/test-support/expect-same-draws.js";
import fittedInflections from "../corpus/english-inflections-v1.json" with { type: "json" };

const unconditioned = createGenerator({ ...englishConfig, morphology: { ...morphology, fittedInflections: undefined } });
const prototype = createGenerator({ ...englishConfig, morphology: { ...morphology, fittedInflections } });

// The host check runs before any vowel changes at the suffix boundary.
function weakIngHost(trace: WordTrace): boolean {
  const root = trace.stages.find(stage => stage.name === "repairAffixBoundaryNucleus" ||
    stage.name === "assembleMorphology")?.before;
  if (!root || root.length < 2) return false;
  const last = root.at(-1)!;
  return !last.stress && last.nucleus.join(" ") === "ɪ" && last.coda.join(" ") === "ŋ";
}

describe("English fitted inflections (#658)", () => {
  it("keeps the planned -s in boventials when the final /l/ multiplier would switch it", () => {
    const word = prototype.generateWord({ seed: 534, trace: true });
    expect(word.written.clean).toBe("boventials");
    const decision = word.trace!.morphology!.inflection!;
    expect(decision).toMatchObject({ planned: "s", selected: "s", switchProbability: 0 });
    expect(decision.contexts).toContain("rime U ə l");
    const broad = targetProbability({ ...fittedInflections, oddsByRime: {}, oddsBySyllable: {} },
      decision.prior, decision.contexts);
    expect((broad - decision.prior) / (1 - decision.prior)).toBeGreaterThan(decision.roll);
  });

  it("uses the full /ʃən/ estimate for stressions and still allows an -ed exception", () => {
    const word = prototype.generateWord({ seed: 12477, trace: true });
    const decision = word.trace!.morphology!.inflection!;
    expect(word.written.clean).toBe("stressions");
    expect(word.lexical!.root).toEqual(generateWord({ seed: 12477 }).lexical!.root);
    expect(decision).toMatchObject({
      planned: "ed", selected: "s", calibration: { context: "syllable U ʃ ə n" },
    });
    const plain = targetProbability({ ...fittedInflections, oddsByFinal: {}, oddsByRime: {}, oddsBySyllable: {} },
      decision.prior, decision.contexts);
    const scaled = plain * decision.calibration!.multiplier;
    expect(decision.fitted).toBeCloseTo(scaled / (scaled + 1 - plain), 10);
    const rimeOnly = targetProbability({ ...fittedInflections, oddsBySyllable: undefined },
      decision.prior, decision.contexts);
    expect((decision.prior - rimeOnly) / decision.prior).toBeLessThan(decision.roll);
    expect(decision.switchProbability).toBeGreaterThan(decision.roll);

    const exception = prototype.generateWord({ seed: 3400, trace: true });
    expect(exception.trace!.morphology!.inflection).toMatchObject({
      planned: "ed", selected: "ed", calibration: { context: "syllable U ʃ ə n" },
    });
  });

  it("reduces -ing after /mən/ while retaining exceptions on the same ending", () => {
    const shifted = prototype.generateWord({ seed: 14857, trace: true });
    const kept = prototype.generateWord({ seed: 14630, trace: true });
    const decision = shifted.trace!.morphology!.inflection!;
    const exception = kept.trace!.morphology!.inflection!;
    expect(shifted.written.clean).toBe("demans");
    expect(kept.written.clean).toBe("autimaning");
    expect(decision).toMatchObject({
      planned: "ing", selected: "s", calibration: { context: "syllable U m ə n" },
    });
    expect(exception).toMatchObject({ planned: "ing", selected: "ing", calibration: decision.calibration });
    expect(decision.roll).toBeLessThan(decision.switchProbability);
    expect(exception.roll).toBeGreaterThan(exception.switchProbability);
    const fallback = prototype.generateWord({ seed: 799, trace: true }).trace!.morphology!.inflection!;
    expect(fallback.calibration?.context).toBe("rime U ə n");
    expect(fallback.fitted).toBeGreaterThan(decision.fitted);
  });

  it.each([
    { seed: 145515, spelling: "roftened", selected: "ed" },
    { seed: 2354780394, spelling: "perfening", selected: "ing" },
    { seed: 8701, spelling: "muffens", selected: "s" },
  ])("replays the /fən/ choice for $spelling from a planned -s", ({ seed, spelling, selected }) => {
    const word = prototype.generateWord({ seed, trace: true });
    expect(word.written.clean).toBe(spelling);
    expect(word.trace!.morphology!.inflection).toMatchObject({
      planned: "s", selected, calibration: { context: "syllable U f ə n" },
    });
  });

  it.each([
    [813, "jafforts", "final P t", "s", "s"],
    [2278, "strogeeds", "final P d", "s", "s"],
    [324, "reharbeats", "final S t", "s", "s"],
    [765, "stacards", "final S d", "ing", "s"],
    [1782, "flaroids", "final U d", "ed", "s"],
    [2269, "pensiding", "final S d", "ing", "ing"],
    [5732, "belsteeding", "final P d", "s", "ing"],
    [36334, "triated", "final U t", "ing", "ed"],
    [4286, "fosting", "final M t", "ed", "ing"],
    [1457, "omanding", "final U d", "ing", "ing"],
    [4352, "naboning", "final P n", "ed", "ing"],
  ] as const)("replays the placement of the suffix for seed %i", (seed, spelling, context, planned, selected) => {
    const [word] = expectSameWordsAndDraws(() => prototype.generateWord({ seed, trace: true }),
      () => prototype.generateWord({ seed }), String(seed));
    expect(word.written.clean).toBe(spelling);
    expect(word.trace!.morphology!.inflection).toMatchObject({ planned, selected, transfer: { context } });
    expect(word.trace!.morphology!.realization!.suffix!.planned.written).toBe(selected);
  });

  it("keeps the -ed share among -ed and -ing near the dictionary after each stop", () => {
    const rand = createSeededRng(658060);
    const afterT: string[] = [], afterD: string[] = [];
    for (let i = 0; i < 20_000; i++) {
      const word = prototype.generateWord({ rand, trace: true });
      const suffix = word.trace!.morphology!.suffix;
      if (suffix !== "ed" && suffix !== "ing") continue;
      const final = word.lexical!.root.at(-1)!.coda.at(-1)?.sound;
      if (final === "t") afterT.push(suffix);
      if (final === "d") afterD.push(suffix);
    }
    const edShare = (forms: string[]) => forms.filter(form => form === "ed").length / forms.length;
    expect(afterT.length).toBeGreaterThan(450);
    expect(afterD.length).toBeGreaterThan(125);
    // Audited linked forms, counting one vote for each -ed or -ing spelling.
    expect(Math.abs(edShare(afterT) - 995 / 1860)).toBeLessThan(0.1);
    expect(Math.abs(edShare(afterD) - 241 / 510)).toBeLessThan(0.12);
    expect(Math.abs(edShare([...afterT, ...afterD]) - 1236 / 2370)).toBeLessThan(0.08);
  });

  it.each([
    { seed: 4495, stress: "ˌ", context: "rime S əʊ n", spelling: "lawnshowns", selected: "s" },
    { seed: 4758, stress: "ˈ", context: "rime P əʊ n", spelling: "lorgoening", selected: "ing" },
    { seed: 14128, stress: "ˌ", context: "final S ŋ", spelling: "reshings", selected: "s" },
    { seed: 1965, stress: "ˌ", context: "rime S eɪ t", spelling: "altigating", selected: "ing" },
  ])("uses the lexical root's stress for $spelling", ({ seed, stress, context, spelling, selected }) => {
    const word = prototype.generateWord({ seed, trace: true });
    expect(word.lexical!.root.at(-1)!.stress).toBe(stress);
    expect(word.written.clean).toBe(spelling);
    expect(word.trace!.morphology!.inflection).toMatchObject({
      planned: "s", selected, calibration: { context },
    });
  });

  it.each([
    { seed: 218, planned: "s", selected: "ed" },
    { seed: 131, planned: "ing", selected: "s" },
    { seed: 79, planned: "ed", selected: "s" },
    { seed: 286, planned: "s", selected: "ing" },
  ])("replays the winning choice and allomorph with seed $seed", ({ seed, planned, selected }) => {
    const original = generateWord({ seed, trace: true });
    const [word] = expectSameWordsAndDraws(() => prototype.generateWord({ seed, trace: true }),
      () => prototype.generateWord({ seed }), String(seed));
    const trace = word.trace!.morphology!;
    expect(original.trace!.morphology!.suffix).toBe(planned);
    expect(trace.inflection).toMatchObject({ planned, selected });
    expect(trace.inflection!.roll).toBeLessThan(trace.inflection!.switchProbability);
    expect(trace.suffix).toBe(selected);
    expect(trace.syllableReduction).toBe(selected === "ing" ? 1 : 0);
    expect(trace.realization!.suffix!.planned.written).toBe(selected);
    expect(trace.realization!.emittedParts.map(part => part.text).join("")).toBe(word.written.clean);
    expect(trace.hostRedraws).toBeUndefined();
    expect(word.lexical!.root).toEqual(original.lexical!.root);
  });

  it.each(["ing", "ed"])("always selects -s for a planned -%s after unstressed /ɪŋ/", planned => {
    const { word: control, options } = findExample(candidate =>
      candidate.trace!.morphology!.suffix === planned && weakIngHost(candidate.trace!),
    { generator: unconditioned, property: `unstressed /ɪŋ/ before -${planned}`, limit: 5000 });
    const [word] = expectSameWordsAndDraws(() => generateWord(options),
      () => generateWord({ ...options, trace: false }), "unstressed /ɪŋ/");
    expect(word.lexical!.root).toEqual(control.lexical!.root);
    const decision = word.trace!.morphology!.inflection!;
    expect(decision).toMatchObject({
      planned, selected: "s", fitted: 0, switchProbability: 1, calibration: { context: "rime U ɪ ŋ", multiplier: 0 },
    });
    expect(word.trace!.morphology!.realization!.suffix!.resolved.phonemes).toEqual(["z"]);
  });

  it("redirects even a roll that would keep -ing in the smoothed experiment", () => {
    const { word, options } = findExample(candidate => {
      const choice = candidate.trace!.morphology!.inflection;
      return choice?.planned === "ing" && weakIngHost(candidate.trace!) && choice.roll >= choice.switchProbability;
      // About 1 word in 20,000 to 80,000 rolls this high, so start near a known one.
    }, { generator: prototype, property: "a high roll for -ing after weak /ɪŋ/", firstSeed: 130000, limit: 30000 });
    const exception = word.trace!.morphology!.inflection!;
    expect(exception.selected).toBe("ing");
    expect(generateWord(options).trace!.morphology!.inflection).toMatchObject({
      planned: "ing", selected: "s", fitted: 0, switchProbability: 1, roll: exception.roll,
    });
  });

  it.each(["monosyllabic", "stressed"])("leaves %s /ɪŋ/ alone", kind => {
    const { word: control, options } = findExample(candidate => {
      const root = candidate.lexical!.root, last = root.at(-1)!;
      const matches = kind === "monosyllabic" ? root.length === 1 : root.length > 1 && !!last.stress;
      return matches && last.nucleus[0].sound === "ɪ" && last.coda.length === 1 && last.coda[0].sound === "ŋ" &&
        ["ed", "ing", "s"].includes(candidate.trace!.morphology!.suffix ?? "");
    }, { generator: unconditioned, property: `a suffix after ${kind} /ɪŋ/`, limit: 40000 });
    const word = generateWord(options);
    expect(word.trace!.morphology!.inflection).toBeUndefined();
    expect(word).toEqual(control);
  });

  it("keeps the root of cumestinging and changes the attached form on draw 2320", () => {
    const before = createSeededRng(69212153);
    const after = createSeededRng(69212153);
    for (let i = 0; i < 2320; i++) {
      unconditioned.generateWord({ rand: before });
      generateWord({ rand: after });
    }
    const control = unconditioned.generateWord({ rand: before, trace: true });
    const word = generateWord({ rand: after, trace: true });
    expect(control.written.clean).toBe("cumestinging");
    expect(word.written.clean).toBe("cumestings");
    expect(word.lexical!.root).toEqual(control.lexical!.root);
    expect(word.trace!.morphology!.inflection).toMatchObject({
      planned: "ing", selected: "s", contexts: expect.arrayContaining(["rime U ɪ ŋ"]),
    });
    expect(word.trace!.morphology!.realization!.suffix!.resolved.phonemes).toEqual(["z"]);
  });

  it("gives each default ending the dictionary's own share of -ed and -ing", () => {
    const model = morphology.fittedInflections!;
    const weight = (name: string) => morphology.suffixes.find(suffix => suffix.written === name)!.frequency;
    const targets = weight("ed") + weight("ing");
    const prior = targets / (targets + weight("s"));
    expect(Object.keys(model.counts).sort()).toEqual([...model.onlyContexts!].sort());
    const table = fittedInflections.counts as Record<string, number[]>;
    const short = model.counts["rime 2 U i:"], long = model.counts["rime 3+ U i:"];
    expect([short[0] + long[0], short[1] + long[1]]).toEqual(table["rime U i:"]);
    for (const [key, [verb, plural]] of Object.entries(model.counts)) {
      if (!key.endsWith(" i:")) expect([verb, plural], key).toEqual(table[key]);
      expect(targetProbability(model, prior, [key]), key).toBeCloseTo(verb / (verb + plural), 3);
    }
  });

  it("changes only planned -ed and -ing after the listed endings across a paired stream", () => {
    const before = createSeededRng(69212153);
    const after = createSeededRng(69212153);
    const listed = new Set(morphology.fittedInflections!.onlyContexts);
    const unexpected: number[] = [];
    const changed = new Set<string>();
    for (let i = 0; i < 7000; i++) {
      const control = unconditioned.generateWord({ rand: before, trace: true });
      const word = generateWord({ rand: after, trace: true });
      const a = control.trace!, b = word.trace!;
      const choice = b.morphology!.inflection;
      const suffix = a.morphology!.suffix;
      const ending = choice?.contexts.find(key => listed.has(key));
      if (a.random!.key !== b.random!.key || a.morphology!.prefix !== b.morphology!.prefix ||
        a.morphology!.template !== b.morphology!.template || (choice && !ending)) unexpected.push(i);
      if (ending && (suffix === "ed" || suffix === "ing") && choice!.roll < choice!.switchProbability) {
        changed.add(ending);
        if (b.morphology!.suffix !== "s") unexpected.push(i);
      } else if (word.written.clean !== control.written.clean) unexpected.push(i);
    }
    expect(unexpected).toEqual([]);
    expect(changed).toEqual(listed);
  });

  it("reduces -ed and -ing on weak endings while keeping the suffix mix and word streams stable", () => {
    const a = createSeededRng(69212153);
    const b = createSeededRng(69212153);
    const changes: string[] = [];
    const weak = new Set(["rime U ɪ ŋ", "rime U ɪ k", "syllable U ʃ ə n"]);
    const target = (suffix?: string) => Number(suffix === "ed" || suffix === "ing");
    let schwaLCount = 0, schwaLBefore = 0, schwaLAfter = 0;
    let shunCount = 0, shunBefore = 0, shunAfter = 0;
    let otherSchwaNCount = 0, otherSchwaNAfter = 0;
    const finals = new Set(["n", "k", "l", "r"]);
    const primary: string[] = [], secondary: string[] = [], secondaryAte: string[] = [];
    const primaryStops: number[] = [], weakD: number[] = [], weakT: number[] = [];
    const weakIng: number[] = [];
    let before = 0, after = 0, totalBefore = 0, totalAfter = 0;
    for (let i = 0; i < 12_000; i++) {
      const control = unconditioned.generateWord({ rand: a, trace: true }).trace!;
      const word = prototype.generateWord({ rand: b, trace: true });
      const candidate = word.trace!;
      const x = control.morphology!, y = candidate.morphology!;
      if (control.random!.key !== candidate.random!.key || x.prefix !== y.prefix || x.template !== y.template
        || x.suffix !== (y.inflection?.planned ?? y.suffix)) changes.push(String(i));
      totalBefore += target(x.suffix);
      totalAfter += target(y.suffix);
      const root = word.lexical!.root;
      const last = root.at(-1)!;
      if (y.inflection && root.length > 1) {
        const final = last.coda.at(-1)?.sound;
        if (last.stress === "ˈ" && (final === "t" || final === "d")) primaryStops.push(y.inflection.fitted);
        if (last.stress !== "ˈ" && final === "d") weakD.push(y.inflection.fitted);
        if (!last.stress && final === "t") weakT.push(y.inflection.fitted);
      }
      if (y.inflection && root.length > 1 && last.stress) {
        const final = last.coda.at(-1)?.sound;
        if (final && finals.has(final)) {
          const choices = last.stress === "ˈ" ? primary : secondary;
          choices.push(y.inflection.selected);
        }
        if (last.stress === "ˌ" && last.nucleus[0].sound === "eɪ" && last.coda.length === 1 && final === "t") {
          secondaryAte.push(y.inflection.selected);
        }
      }
      if (y.inflection?.contexts.includes("rime U ə l")) {
        schwaLCount++;
        schwaLBefore += target(x.suffix);
        schwaLAfter += target(y.suffix);
      }
      if (y.inflection?.contexts.includes("syllable U ʃ ə n")) {
        shunCount++;
        shunBefore += target(x.suffix);
        shunAfter += target(y.suffix);
      } else if (y.inflection?.contexts.includes("rime U ə n")) {
        otherSchwaNCount++;
        otherSchwaNAfter += target(y.suffix);
      }
      if (!y.inflection?.contexts.some(key => weak.has(key))) continue;
      if (y.inflection.contexts.includes("rime U ɪ ŋ")) weakIng.push(y.inflection.fitted);
      before += target(x.suffix);
      after += target(y.suffix);
    }
    expect(changes).toEqual([]);
    const mean = (values: number[]) => values.reduce((sum, p) => sum + p, 0) / values.length;
    expect(primaryStops.length).toBeGreaterThan(35);
    expect(weakD.length).toBeGreaterThan(45);
    expect(weakT.length).toBeGreaterThan(60);
    expect(mean(primaryStops)).toBeGreaterThan(0.65);
    expect(mean(primaryStops)).toBeLessThan(0.8);
    expect(mean(weakD)).toBeLessThan(0.25);
    expect(mean(weakT)).toBeGreaterThan(0.19);
    expect(mean(weakT)).toBeLessThan(0.27);
    const rate = (choices: string[]) => choices.filter(target).length / choices.length;
    expect(primary.length).toBeGreaterThan(35);
    expect(secondary.length).toBeGreaterThan(50);
    expect(secondaryAte.length).toBeGreaterThan(10);
    expect(rate(primary)).toBeGreaterThan(0.5);
    expect(rate(secondary)).toBeLessThan(0.4);
    expect(secondary).toContain("ing");
    expect(rate(secondaryAte)).toBeGreaterThan(0.65);
    expect(schwaLCount).toBeGreaterThan(50);
    expect(Math.abs(schwaLAfter - schwaLBefore) / schwaLCount).toBeLessThan(0.1);
    expect(shunCount).toBeGreaterThan(30);
    expect(shunAfter).toBeLessThan(shunBefore / 2);
    // Among the three participating suffixes, the dictionary has 185 of 487.
    expect(otherSchwaNCount).toBeGreaterThan(50);
    expect(Math.abs(otherSchwaNAfter / otherSchwaNCount - 185 / 487)).toBeLessThan(0.1);
    expect(before).toBeGreaterThan(20);
    expect(after).toBeLessThan(before / 2);
    expect(weakIng.length).toBeGreaterThan(10);
    expect(mean(weakIng)).toBeLessThan(0.05);
    expect(Math.abs(totalAfter - totalBefore)).toBeLessThan(240);
  });
});
