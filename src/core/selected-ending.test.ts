import { expect, it } from "vitest";
import { createGenerator, createSeededRng, englishConfig, generateWord } from "../index.js";
import { verifyBaseSpellingEvidence } from "./spelling-evidence.js";

const { unstressedRootEnding, ...pronunciation } = englishConfig.pronunciation;
const control = createGenerator({ ...englishConfig, pronunciation });

it.each([
  [2604250, "ronstric", "ˈrɑn.strɪk"],
  [2605229, "lavelics", "ˈleɪv.lɪks"],
  [3031502, "feistrics", "ˈfaɪ.strɪks"],
  [619197640, "inclamstics", "ˌɪnˈkʰlæm.stɪks"],
] as const)("changes only the unstressed root vowel in seed %i", (seed, spelling, ipa) => {
  const original = control.generateWord({ seed, trace: true });
  const word = generateWord({ seed, trace: true });
  expect(word.written.clean).toBe(spelling);
  expect(word.written).toEqual(original.written);
  expect(word.pronunciation).toBe(ipa);
  expect(original.pronunciation).toBe(ipa.replace("ɪk", "i:k"));
  expect(word.trace!.selection).toEqual(original.trace!.selection);
  expect(word.trace!.morphology).toEqual(original.trace!.morphology);
  const lexical = word.lexical!;
  const index = lexical.rootSyllableStart + lexical.root.length - 1;
  for (const syllable of [lexical.root.at(-1)!, lexical.syllables[index], word.syllables[index]]) {
    expect(syllable.nucleus[0].sound).toBe("ɪ");
    expect(syllable.stress).toBeUndefined();
  }
  const stage = word.trace!.stages.find(s => s.name === "readUnstressedEnding")!;
  expect(stage.before.at(-1)!.nucleus).toEqual(["i:"]);
  expect(stage.after.at(-1)!.nucleus).toEqual(["ɪ"]);
  expect(word.trace!.graphemeSelections.at(-2)!.phoneme).toBe("ɪ");
  expect(word.trace!.repairs).toContainEqual(expect.objectContaining({
    rule: "readUnstressedEnding", before: "i:", after: "ɪ",
  }));
  verifyBaseSpellingEvidence(word.trace!.baseSpelling!, englishConfig);
  const plain = { ...word };
  delete plain.trace;
  expect(plain).toEqual(generateWord({ seed }));
});

it.each([
  [2604260, "glelaics"], // different vowel and spelling
  [2614591, "allicks"], // base spelling ends in -ick
  [3002117, "grancikist"], // a suffix vowel would change too
  [3017785, "comedic"], // the alternative would respell the root
  [2616318, "bansemplics"], // adjacent short vowels after reduction
  [2607805, "blaggethics"],
  [618289582, "prinecticly"], // three consecutive short vowels
  [3104984, "elessic"], // fallback
] as const)("preserves the entire original trace when declining seed %i", (seed, spelling) => {
  const word = generateWord({ seed, trace: true });
  expect(word.written.clean).toBe(spelling);
  expect(word).toEqual(control.generateWord({ seed, trace: true }));
});

it("uses exactly one stream key even when the selected attempt is replayed", () => {
  const next = createSeededRng(2605229);
  let calls = 0;
  expect(generateWord({ rand: () => { calls++; return next(); } }).pronunciation).toBe("ˈleɪv.lɪks");
  expect(calls).toBe(2);
});

it("respects the configured root rime ban before spelling the alternative", () => {
  const constraints = englishConfig.codaConstraints;
  const codaConstraints = {
    ...constraints,
    bannedNucleusCodaCombinations: [
      ...constraints?.bannedNucleusCodaCombinations ?? [],
      { nucleus: ["ɪ"], coda: ["k"] },
    ],
  };
  const generator = createGenerator({ ...englishConfig, codaConstraints });
  const word = generator.generateWord({ seed: 2605229, trace: true });
  expect(word.written.clean).toBe("lavelics");
  expect(word.pronunciation).toBe("ˈleɪv.li:ks");
});

it("keeps the original attempt distribution and spellings over a deterministic sample", () => {
  expect(unstressedRootEnding?.letters).toBe("ic");
  let changes = 0;
  for (let seed = 2604000; seed < 2605000; seed++) {
    const before = control.generateWord({ seed, trace: true });
    const after = generateWord({ seed, trace: true });
    expect(after.written).toEqual(before.written);
    expect(after.trace!.selection).toEqual(before.trace!.selection);
    if (after.pronunciation !== before.pronunciation) {
      changes++;
      expect(after.trace!.graphemeSelections.map(g => g.selected).join("")).toMatch(/ic$/);
      expect(after.lexical!.root.at(-1)!.nucleus[0].sound).toBe("ɪ");
    }
  }
  expect(changes).toBeGreaterThan(0);
});
