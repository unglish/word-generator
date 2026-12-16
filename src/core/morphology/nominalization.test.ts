import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../index.js";
import { expectSameWordsAndDraws } from "../../test-support/expect-same-draws.js";

const morphology = englishConfig.morphology!;
const family = morphology.suffixes.filter(affix => affix.hostGroup === "nominalization");
const ing = morphology.suffixes.find(affix => affix.written === "ing")!;

// Oversample the rare family. Keep an unrelated option for open hosts.
const generator = createGenerator({
  ...englishConfig,
  morphology: {
    ...morphology,
    templateWeights: { bare: 0, prefixed: 0, suffixed: 1, both: 0 },
    suffixes: [...family, { ...ing, frequency: 1 }],
  },
});

describe("English nominalizations (#462)", () => {
  const words = Array.from({ length: 2000 }, (_, seed) => generator.generateWord({ seed, trace: true }));
  const examples = (suffix: string) => words.filter(word => word.trace!.morphology!.suffix === suffix);

  it("preserves the measured weight and favors -ation among linked forms", () => {
    expect(family.reduce((sum, affix) => sum + affix.frequency, 0)).toBeCloseTo(14 + 5);
    const share = examples("ation").length / (examples("ation").length + examples("ition").length + examples("ution").length);
    expect(share).toBeGreaterThan(0.84);
    expect(share).toBeLessThan(0.93);
  });

  it.each([["ation", "eɪ"], ["ition", "ɪ"], ["ution", "u"]])("stresses the linking vowel in -%s", (suffix, vowel) => {
    const linked = examples(suffix);
    expect(linked.length).toBeGreaterThan(0);
    for (const word of linked) {
      expect(word.written.clean.endsWith(suffix)).toBe(true);
      expect(word.trace!.morphology!.realization!.suffix!.resolved.phonemes).toEqual([vowel, "ʃ", "ə", "n"]);
      expect(word.lexical!.syllables.slice(-3).map(syl => syl.stress)).toEqual([undefined, "ˈ", undefined]);
      expect(word.syllables.at(-2)!.nucleus.map(phone => phone.sound)).toEqual([vowel]);
    }
  });

  it.each([
    { suffix: "tion", hosts: ["k", "p"], spelling: /[cp]tion$/ },
    { suffix: "sion", hosts: ["l", "n"], spelling: /[ln]sion$/ },
  ])("keeps bare -$suffix on matching hosts", ({ suffix, hosts, spelling }) => {
    const bare = examples(suffix);
    expect(new Set(bare.map(word => word.lexical!.root.at(-1)!.coda.at(-1)?.sound))).toEqual(new Set(hosts));
    for (const word of bare) {
      expect(word.written.clean).toMatch(spelling);
      expect(word.syllables.at(-2)!.stress).toBe("ˈ");
    }
  });

  it("prefers a compatible relative and falls back to the pool when none fits", () => {
    const redraws = words.flatMap(word => word.trace!.morphology!.hostRedraws ?? []);
    expect(redraws.some(draw => draw.selected === "ation")).toBe(true);
    expect(redraws.some(draw => draw.selected === "ing")).toBe(true);
    expect(redraws.filter(draw => draw.selected === "ing" && draw.compatibleCount !== 1)).toEqual([]);
    for (let seed = 0; seed < 100; seed++) {
      expectSameWordsAndDraws(() => generator.generateWord({ seed, trace: true }), () => generator.generateWord({ seed }), `seed ${seed}`);
    }
  });
});
