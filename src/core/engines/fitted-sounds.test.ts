/** The onset, vowel and coda of one syllable, each drawn from a dictionary's counts. */
import { describe, expect, it } from "vitest";
import { estimateClassBackoff, outcomeProbability } from "../../../evaluation/corpus/fit-estimate.js";
import { histogram } from "../../../evaluation/corpus/joint.js";
import { createGenerator, createSeededRng, englishConfig } from "../../index.js";
import type { Phoneme } from "../../types.js";
import { buildPhonology } from "../phonology.js";
import type { FittedEngineTables, FittedWeightedOutcome } from "./fitted-data.js";
import { createOnsetSampler, type OnsetContext } from "./fitted-onsets.js";
import { createCodaSampler, createFinalRimes, type CodaContext } from "./fitted-rimes.js";
import { createVowelSampler, type VowelContext } from "./fitted-vowels.js";

const { root } = englishConfig;
const tables = root.fittedRoots;
const phonology = buildPhonology(englishConfig);
const STRESSES = ["P", "S", "U"] as const;
const LENGTHS = ["2", "3", "4+"] as const;

/** The phonemes of "k w". One that English lacks gets the features of a /k/. */
const phones = (sounds: string): Phoneme[] => sounds.split(" ").filter(Boolean).map((sound) =>
  phonology.phonemeBySound.get(sound) ?? { ...phonology.inventory.onset[0], sound });
const soundsOf = (phonemes: readonly Phoneme[]) => phonemes.map(({ sound }) => sound).join(" ");
const total = (rows: readonly FittedWeightedOutcome[]) => rows.reduce((sum, { weight }) => sum + weight, 0);

describe("vowels", () => {
  const noFactors = { ...tables, onsetVowels: {}, vowelPairs: {} };
  type Syllable = Partial<Omit<VowelContext, "onset" | "place">> & { onset?: string; stress?: "P" | "S" | "U"; target?: Readonly<Record<string, number>> };

  /** The exact chance of each vowel. Each one fills one interval of the random numbers, whose end a bisection finds. */
  function chancesOf(model: FittedEngineTables, { onset = "", stress = "P", target = {}, ...syllable }: Syllable): Map<string, number> {
    const drawVowel = createVowelSampler(model, phonology, createFinalRimes(model));
    const context: VowelContext = {
      pos: "init", codaLength: 0, rootLength: undefined, previousVowel: undefined, penalty: undefined,
      onset: phones(onset), place: { level: stress, share: 1, vowels: new Map(Object.entries(target)) }, ...syllable,
    };
    const at = (roll: number) => drawVowel(context, () => roll).sound;
    const chances = new Map<string, number>();
    for (let start = 0; start < 1;) {
      const vowel = at(start);
      let [low, high] = [start, 1];
      for (let middle = (low + high) / 2; middle > low && middle < high; middle = (low + high) / 2) {
        if (at(middle) === vowel) low = middle;
        else high = middle;
      }
      chances.set(vowel, high - start);
      start = high;
    }
    return chances;
  }
  const chanceOf = (chances: ReadonlyMap<string, number>, ...vowels: string[]) => vowels.reduce((sum, vowel) => sum + (chances.get(vowel) ?? 0), 0);

  it.each([
    ["init", "P", "s"], ["init", "U", "ʒ"], ["init", "U", "zzz"], ["medial", "U", "t"], ["final", "U", "k"],
  ] as const)("after %s:%s|%s match an independent estimate within 1e-12", (pos, stress, onset) => {
    const counts = histogram();
    for (const [context, rows] of Object.entries(tables.nucleusByOnsetStress)) {
      const [place, last] = context.split("|");
      if (place !== `${pos}:${stress}`) continue;
      for (const { outcome, weight } of rows) counts.counts[`${pos}|${last} ${outcome}`] = weight;
      counts.total += total(rows);
    }
    const model = estimateClassBackoff(counts, "nucleusOnset", 64);
    const chances = chancesOf(noFactors, { pos, stress, onset });
    expect([...chances.keys()].sort()).toEqual(model.vocabulary);
    const errors = model.vocabulary.map((vowel) => Math.abs(chanceOf(chances, vowel) - outcomeProbability(model, "nucleusOnset", `${pos}|${onset}`, vowel)));
    expect(Math.max(...errors)).toBeLessThan(1e-12);
  });

  // The counts after the onset are corrected by the share that its thin or thick counts gave each vowel.
  it("have the shares their stress gives them after an onset no root has", () => {
    const chances = chancesOf(noFactors, { pos: "medial", stress: "U", onset: "zzz", target: { ə: 0.5, ɪ: 0.48, ɔɪ: 0.02 } });
    expect(chanceOf(chances, "ɔɪ") / chanceOf(chances, "ə")).toBeCloseTo(0.04, 12);
    expect(chanceOf(chances, "ɪ") / chanceOf(chances, "ə")).toBeCloseTo(0.96, 12);
  });

  it("have those shares after an onset whose counts are like every other's", () => {
    const rows = [{ outcome: "ə", weight: 4863 }, { outcome: "ɪ", weight: 1040 }, { outcome: "ɔɪ", weight: 1 }];
    const same = { ...noFactors, nucleusByOnsetStress: { "medial:U|t": rows }, nucleusByOnsetClassStress: { "medial:U|consonant:stop": rows } };
    const target = { ə: 0.45, ɪ: 0.35, ɔɪ: 0.2 };
    const chances = chancesOf(same, { pos: "medial", stress: "U", onset: "t", target });
    for (const [vowel, share] of Object.entries(target)) expect(chanceOf(chances, vowel)).toBeCloseTo(share, 12);
  });

  it("have the shares of open one-syllable roots in an open one-syllable root", () => {
    const open = tables.rimeByPosStress["mono:P"].filter(({ outcome }) => !outcome.includes(" "));
    const chances = chancesOf(noFactors, { pos: "mono", onset: "zzz" });
    const ratios = open.map(({ outcome, weight }) => chanceOf(chances, outcome) / (weight / total(open)));
    expect(open.length).toBeGreaterThan(5);
    expect(Math.max(...ratios) - Math.min(...ratios)).toBeLessThan(1e-9);
  });

  it("can be ones that only the stress table has in that place, but never ones the language lacks", () => {
    const inPlace = Object.entries(tables.nucleusByOnsetStress).filter(([place]) => place.startsWith("init:U|"))
      .flatMap(([, rows]) => rows.map(({ outcome }) => outcome));
    expect(inPlace).not.toContain("ɔɪ");
    const others = Object.fromEntries(inPlace.map((vowel) => [vowel, 0]));
    const chances = chancesOf(noFactors, { stress: "U", target: { ...others, ɔɪ: 0.9, "not-a-phoneme": 0.1 } });
    expect(chanceOf(chances, "ɔɪ")).toBeGreaterThan(0.99);
    expect([...chances.keys()]).not.toContain("not-a-phoneme");
  });

  it("depend on the planned coda length by the counts of closed syllables", () => {
    // /eɪ/ has 9 single codas and 1 cluster, /ɛ/ has 3 and 7. Open syllables do not count.
    const rimes = [["eɪ", 50], ["eɪ t", 9], ["eɪ k s", 1], ["ɛ t", 3], ["ɛ k s", 5], ["ɛ k s t", 2]] as const;
    const toy = { ...noFactors, rimeByPosStress: { ...tables.rimeByPosStress, "final:S": rimes.map(([outcome, weight]) => ({ outcome, weight })) } };
    const odds = (codaLength: number) => {
      const chances = chancesOf(toy, { pos: "final", stress: "S", codaLength });
      return chanceOf(chances, "eɪ") / chanceOf(chances, "ɛ");
    };
    // One more syllable at the overall shares: 12 of 20 are single and 8 of 20 are clusters.
    expect(odds(1) / odds(0)).toBeCloseTo((9 + 0.6) / (3 + 0.6), 12);
    expect(odds(2) / odds(0)).toBeCloseTo((1 + 0.4) / (7 + 0.4), 12);
  });

  it.each([["mono", "P"], ["final", "S"]] as const)("are seldom long before a cluster in English %s:%s syllables", (pos, stress) => {
    const long = (codaLength: number) => chanceOf(chancesOf(tables, { pos, stress, codaLength }), "eɪ", "aɪ", "i:", "əʊ", "u");
    expect(long(2)).toBeLessThan(long(1) / 2);
    expect(long(3)).toBe(long(2));
  });

  describe("after a whole onset", () => {
    const lastSoundOnly = { ...tables, onsetVowels: {} };
    const ooShare = (model: FittedEngineTables, syllable: Syllable) => chanceOf(chancesOf(model, { onset: "k w", ...syllable }), "u");

    it("lean on its own counts as much as on 16 syllables at the shares after its last sound", () => {
      const toy = { ...tables, onsetVowels: { "k w": { vowels: { æ: 9, ɪ: 1 }, places: { "init:P": 10 } } } };
      const [before, after] = [chancesOf(lastSoundOnly, { onset: "k w" }), chancesOf(toy, { onset: "k w" })];
      for (const [vowel, count] of [["æ", 9], ["ɪ", 1], ["u", 0]] as const) {
        expect(chanceOf(after, vowel)).toBeCloseTo((count + 16 * chanceOf(before, vowel)) / (10 + 16), 12);
      }
    });

    it("tell \"kw\" from \"w\", and one-syllable roots less than longer ones", () => {
      expect(chancesOf(lastSoundOnly, { onset: "k w" })).toEqual(chancesOf(lastSoundOnly, { onset: "w" }));
      expect(tables.onsetVowels["k w"].vowels).not.toHaveProperty("u");
      const kept = (syllable: Syllable) => ooShare(tables, syllable) / ooShare(lastSoundOnly, syllable);
      expect(kept({})).toBeLessThan(1 / 2);
      expect(kept({ pos: "mono", codaLength: 1 })).toBeLessThan(1);
      expect(kept({ pos: "mono", codaLength: 1 })).toBeGreaterThan(kept({}));
    });

    it("go by its last sound when no root has it", () => {
      const others = { ...tables, onsetVowels: Object.fromEntries(Object.entries(tables.onsetVowels).filter(([onset]) => onset !== "k w")) };
      expect(chancesOf(others, { onset: "k w" })).toEqual(chancesOf(lastSoundOnly, { onset: "k w" }));
    });
  });
});

describe("onsets", () => {
  const context: OnsetContext = { pos: "mono", previous: undefined, length: 1, weakCoda: undefined };

  it("never break the rules they are drawn under, even when no onset of the planned length can fit", () => {
    const drawOnset = createOnsetSampler(root, phonology);
    const rand = createSeededRng(21);
    const drawn = Array.from({ length: 64 }, () =>
      drawOnset({ ...context, length: 3 }, (onset) => onset.length === 1 && onset[0].sound !== "j", rand));
    expect(drawn.filter((onset) => onset.length !== 1 || onset[0].sound === "j")).toEqual([]);
  });

  it("of an unstressed last syllable favor the sounds that open weak ones", () => {
    const onsets = [["h", 4], ["w", 2], ["t", 1], ["n", 1], ["s t", 1]] as const;
    const fittedRoots = { ...tables, onsetByPrev: {}, onsetByPos: { ...tables.onsetByPos, final: onsets.map(([outcome, weight]) => ({ outcome, weight })) } };
    const finalSingleOnsets = { h: [50, 40, 10], t: [5, 5, 90] } as const;
    const drawOnset = createOnsetSampler({ ...root, fittedRoots, fittedStress: { ...root.fittedStress, finalSingleOnsets, finalOnsetsByContext: {} } }, phonology);
    const picks = (length: number, weakCoda: number | undefined) => Array.from({ length: 1_000 }, (_, i) =>
      soundsOf(drawOnset({ ...context, pos: "final", length, weakCoda }, () => true, () => (i + 0.5) / 1_000)));
    const ratio = (drawn: readonly string[]) => drawn.filter((onset) => onset === "t").length / drawn.filter((onset) => onset === "h").length;
    expect(ratio(picks(1, undefined))).toBeCloseTo(1 / 4, 2);
    // Half of both sounds' syllables are weak, and ten more at that share smooth each sound.
    expect(ratio(picks(1, 0))).toBeCloseTo((1 / 4) * ((90 + 5) / (10 + 5)) ** (2 / 3), 1);
    expect(new Set(picks(2, 0))).toEqual(new Set(["s t"]));
  });
});

describe("codas", () => {
  const rimes = ["ə m", "ə n", "ə l", "ɪ m", "ɪ n"].map((outcome) => ({ outcome, weight: 1 }));

  /** The codas that evenly spaced random numbers draw from these rimes, where a root can only end in `finals`. */
  function codasOf(
    rows: readonly FittedWeightedOutcome[], finals: readonly string[], finalSchwaCodas: Readonly<Record<string, Readonly<Record<string, number>>>>,
    { onset, vowel, count = 4, ...syllable }: Partial<Omit<CodaContext, "onset" | "vowel">> & { onset: string; vowel: string; count?: number },
  ): string[] {
    const fittedRoots = {
      ...tables, rimeByPos: { ...tables.rimeByPos, final: rows },
      rimeByPosStress: { ...tables.rimeByPosStress, "final:U": rows, "final:S": rows, "medial:U": rows },
    };
    const config = { ...root, fittedRoots, finalCodaCounts: Object.fromEntries(finals.map((coda) => [coda, 1])) };
    const drawCoda = createCodaSampler(config, { ...root.fittedStress, finalSchwaCodas }, phonology, createFinalRimes(tables));
    const context: CodaContext = { pos: "final", stress: "U", rootLength: undefined, length: 1, onset: phones(onset), vowel: phones(vowel)[0], ...syllable };
    return Array.from({ length: count }, (_, i) => soundsOf(drawCoda(context, () => (i + 0.5) / count)));
  }

  it.each<[string, Parameters<typeof codasOf>[3], string]>([
    // No root can end in /l/ here. The other 32 counts give /n/ half of everything and half of its old share.
    ["final schwa after /k/", { onset: "k", vowel: "ə" }, "mnnn"],
    ["final schwa after a cluster", { onset: "s k", vowel: "ə" }, "mmnn"],
    ["final schwa after an onset without counts", { onset: "b", vowel: "ə" }, "mmnn"],
    ["another final vowel", { onset: "k", vowel: "ɪ" }, "mmnn"],
    ["stressed schwa", { onset: "k", vowel: "ə", stress: "S" }, "mmnn"],
    ["schwa inside a root", { onset: "k", vowel: "ə", pos: "medial" }, "mnnl"],
  ])("follow the dictionary's own counts only after a weak final schwa: %s", (_, syllable, drawn) => {
    expect(codasOf(rimes, ["m", "n"], { k: { n: 32, l: 500 }, l: { m: 32 } }, syllable).join("")).toBe(drawn);
  });

  it("move random numbers only to a coda that those counts make likelier, repeated sounds held back", () => {
    const drawn = (counts: Readonly<Record<string, number>>) => codasOf(rimes, ["m", "n", "l"], { l: counts }, { onset: "l", vowel: "ə", count: 1_000 });
    const base = drawn({});
    expect(new Set(base)).toEqual(new Set(["m", "n", "l"]));
    expect(new Set(drawn({ m: 32 }).filter((coda, i) => coda !== base[i]))).toEqual(new Set(["m"]));
  });

  it("are shorter than planned rather than ones the vowel never has", () => {
    const rows = [{ outcome: "æ t", weight: 10 }, { outcome: "ɛ", weight: 5 }];
    const ofLengthTwo = (vowel: string) => new Set(codasOf(rows, ["t", "s,t"], {}, { onset: "", vowel, length: 2 }));
    expect(ofLengthTwo("æ")).toEqual(new Set(["t"]));
    expect(ofLengthTwo("ɛ")).toEqual(new Set([""]));
  });

  it("only end roots in rimes that the dictionary has, with no stressed vowel to repair afterwards", () => {
    const { generateWord } = createGenerator(englishConfig);
    const known = (pos: "mono" | "final", stress: string, rime: string) =>
      [...tables.rimeByPosStress[`${pos}:${stress}`], ...tables.rimeByPos[pos]].some(({ outcome }) => outcome === rime);
    const unknown: string[] = [];
    let closed = 0;
    for (let seed = 0; seed < 2_000; seed++) {
      const { trace } = generateWord({ seed, morphology: false, trace: true });
      for (const traced of [trace, generateWord({ seed, trace: true }).trace]) {
        expect(traced?.repairs.filter(({ rule }) => rule === "repairStressedNuclei"), `seed ${seed}`).toEqual([]);
      }
      const drawn = trace?.stages.find(({ name }) => name === "engineDraws")?.after ?? [];
      const stress = trace?.stress && "pattern" in trace.stress ? trace.stress.pattern.slice(-1) : "P";
      const rime = drawn.slice(-1).flatMap(({ nucleus, coda }) => coda.length ? [...nucleus, ...coda] : []).join(" ");
      if (rime) closed++;
      if (rime && !known(drawn.length === 1 ? "mono" : "final", stress, rime)) unknown.push(rime);
    }
    expect(closed).toBeGreaterThan(500);
    expect(unknown).toEqual([]);
  });
});

describe("root endings by root length", () => {
  const bucketOf = (rime: string) => Math.min(2, rime.split(" ").length - 1);

  it.each(STRESSES)("have counts that add up to all final:%s rimes", (stress) => {
    const summed = new Map<string, number>();
    for (const [rime, count] of LENGTHS.flatMap((length) => Object.entries(tables.finalRimesByLength[length][stress]))) {
      summed.set(rime, (summed.get(rime) ?? 0) + count);
    }
    expect(summed).toEqual(new Map(tables.rimeByPosStress[`final:${stress}`].map(({ outcome, weight }) => [outcome, weight])));
  });

  it("lean on 512 syllables at the overall shares of each coda length", () => {
    const pooled = [["eɪ t", 30], ["ɛ t", 10], ["i:", 5], ["ɛ s t", 2]] as const;
    const finalRimes = createFinalRimes({
      ...tables, rimeByPosStress: { "final:P": pooled.map(([outcome, weight]) => ({ outcome, weight })) },
      finalRimesByLength: { ...tables.finalRimesByLength, 3: { P: { "eɪ t": 1, "ɛ t": 7 }, S: {}, U: {} } },
    });
    expect(finalRimes("3", "P").rows.map(({ outcome, weight }) => [outcome, weight]))
      .toEqual([["eɪ t", 1 + 512 * 0.75], ["ɛ t", 7 + 512 * 0.25], ["i:", 512], ["ɛ s t", 512]]);
  });

  it("turn a vowel's overall share into its share at that length", () => {
    const finalRimes = createFinalRimes(tables);
    const shareOf = (rows: readonly FittedWeightedOutcome[], bucket: number, vowel: string) => {
      const own = rows.filter(({ outcome }) => bucketOf(outcome) === bucket);
      return total(own.filter(({ outcome }) => outcome.split(" ")[0] === vowel)) / total(own);
    };
    for (const [length, stress] of LENGTHS.flatMap((size) => STRESSES.map((level) => [size, level] as const))) {
      const { rows, vowelFactors } = finalRimes(length, stress);
      vowelFactors.forEach((factors, bucket) => factors.forEach((factor, vowel) => {
        expect(shareOf(tables.rimeByPosStress[`final:${stress}`], bucket, vowel) * factor).toBeCloseTo(shareOf(rows, bucket, vowel), 12);
      }));
    }
  });
});
