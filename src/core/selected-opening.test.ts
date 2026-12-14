import { expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord } from "../index.js";
import { verifyBaseSpellingEvidence } from "./spelling-evidence.js";

const { stressedRootOpening, ...pronunciation } = englishConfig.pronunciation;
const control = createGenerator({ ...englishConfig, pronunciation });

it.each([
  [928023499, "echate", "ˈɛ.kət"],
  [918009595, "ecrow", "ˈɛˌkʰrəʊ"],
  [918053743, "ector", "ˈɛk.tʰɚ"],
  [918050603, "ectus", "ˈɛk.təs"],
] as const)("replays only the winning opening at %i", (seed, spelling, ipa) => {
  const before = control.generateWord({ seed, trace: true });
  const after = generateWord({ seed, trace: true });
  expect(before.pronunciation).toBe(ipa.replace("ˈɛ", "ˈɪ"));
  expect(after.pronunciation).toBe(ipa);
  expect(after.written.clean).toBe(spelling);
  expect(after.written).toEqual(before.written);
  expect(after.trace!.selection).toEqual(before.trace!.selection);
  expect(after.trace!.graphemeSelections[0].phoneme).toBe("ɛ");
  expect(after.trace!.repairs).toContainEqual(expect.objectContaining({
    rule: "readStressedOpening", before: "ɪ", after: "ɛ",
  }));
  verifyBaseSpellingEvidence(after.trace!.baseSpelling!, englishConfig);
  const plain = { ...after };
  delete plain.trace;
  expect(plain).toEqual(generateWord({ seed }));
});

it.each([
  918039926, // fallback
  918001276, // spelling changes
  918010344, // prefixed
  918000494, // suffixed
  918000043, // secondary
  918057441, // later stress
  918018240, // written i
  918000321, // longer root
  2605229, // existing -ic replay
])("keeps the complete trace at %i", seed => {
  expect(generateWord({ seed, trace: true })).toEqual(control.generateWord({ seed, trace: true }));
});

it("rejects an inventory mismatch", () => {
  expect(() => createGenerator({ ...englishConfig, pronunciation: {
    ...pronunciation, stressedRootOpening: { ...stressedRootOpening!, target: "k" },
  } })).toThrow(/stressedRootOpening.target/);
});

it("keeps the original vowel when the target is banned before the coda", () => {
  const constraints = englishConfig.codaConstraints;
  const generator = createGenerator({
    ...englishConfig,
    codaConstraints: {
      ...constraints,
      bannedNucleusCodaCombinations: [
        ...constraints?.bannedNucleusCodaCombinations ?? [],
        { nucleus: ["ɛ"], coda: ["k"] },
      ],
    },
  });
  const word = generator.generateWord({ seed: 918050603, trace: true });
  expect(word.written.clean).toBe("ectus");
  expect(word.pronunciation).toBe("ˈɪk.təs");
});

it("preserves spelling and selection across a seeded sample", () => {
  const changes: number[] = [];
  for (let seed = 928002500; seed < 928003500; seed++) {
    const before = control.generateWord({ seed, trace: true });
    const after = generateWord({ seed, trace: true });
    expect(after.written).toEqual(before.written);
    expect(after.trace!.selection).toEqual(before.trace!.selection);
    if (after.pronunciation !== before.pronunciation) {
      expect(after.pronunciation).toBe(before.pronunciation.replace(/^ˈɪ/, "ˈɛ"));
      changes.push(seed);
    }
  }
  expect(changes).toEqual([928002738]);
});
