/** What happens to /ŋk/ before an /s/ that starts the next root syllable, as in *anxious*, *function* and *prankster*. */
import { describe, expect, it } from "vitest";
import { createGenerator, createSeededRng, englishConfig } from "../../index.js";
import { findExample } from "../../test-support/find-example.js";
import { readSounds, writeSounds } from "../../test-support/sounds.js";
import { soundsOf } from "../../utils/phonemes.js";
import { buildPhonology, isLegalJoin } from "../phonology.js";
import { alternateOnsets, dropMedialCoda } from "../syllable-joins.js";

const { root } = englishConfig;
const phonology = buildPhonology(englishConfig);

describe("medial onsets after /ŋk/", () => {
  it.each([
    ["ˈæŋk.sən", "ˈæŋk.ʃən"],
    ["ˈæŋk.səs", "ˈæŋk.ʃəs"],
    ["ˈfæŋk.sɚ", "ˈfæŋk.tɚ"],
    ["sæŋk.ˈsaɪ.mi:", "sæŋk.ˈtaɪ.mi:"],
    // Another whole rime, coda or onset keeps its /s/.
    ["ˈæŋk.səl", "ˈæŋk.səl"],
    ["ˈænk.sən", "ˈænk.sən"],
    ["ˈæk.sən", "ˈæk.sən"],
    ["ˈæŋk.strən", "ˈæŋk.strən"],
    ["ˈæŋk.ən", "ˈæŋk.ən"],
  ])("turn /%s/ into /%s/", (before, after) => {
    const syllables = readSounds(englishConfig, before);
    alternateOnsets(root.medialOnsetAlternations, phonology, syllables, undefined);
    expect(writeSounds(syllables)).toBe(after);
  });

  it.each([
    ["ŋk", "t", true], ["ŋk", "ʃ", true], ["nk", "t", false], ["ŋk", "tr", false], ["ŋk", "tʃ", false],
  ])("license /%s.%s/: %s", (coda, onset, legal) => {
    const [left, right] = readSounds(englishConfig, `æ${coda}.${onset}ə`);
    expect(isLegalJoin(phonology, left.coda, right.onset, root.medialOnsetAlternations)).toBe(legal);
    expect(isLegalJoin(phonology, left.coda, right.onset)).toBe(false);
  });

  it("change in whole words and in the trace, with nothing else in the root", () => {
    const { word, options } = findExample(({ trace }) => trace?.repairs.some(({ rule }) => rule === "alternateMedialOnset") ?? false,
      { property: "an alternated medial onset", firstSeed: 600, limit: 30_000 });
    const before = createGenerator({ ...englishConfig, root: { ...root, medialOnsetAlternations: [] } }).generateWord(options);
    const [repair] = word.trace?.repairs.filter(({ rule }) => rule === "alternateMedialOnset") ?? [];
    expect(repair.before).toBe("s");
    const stage = word.trace?.stages.find(({ name }) => name === "alternateMedialOnset");
    const changed = stage?.after.flatMap((syllable, i) => JSON.stringify(syllable) === JSON.stringify(stage.before[i]) ? [] : [{ ...syllable, onset: ["s"] }]);
    expect(changed).toHaveLength(1);
    expect(stage?.before).toContainEqual(changed?.[0]);
    expect(word.trace?.selection).toEqual(before.trace?.selection);
    expect(word.written.clean).not.toBe(before.written.clean);
  });
});

describe("medial coda drops", () => {
  it.each([
    ["ˈsʌŋk.sɪt", 0.97, "ˈsʌŋ.sɪt"],
    ["ˈsʌŋk.sɪt", 0.99, "ˈsʌŋk.sɪt"],
    // The whole rest of prankster, and nothing else, keeps the /k/.
    ["ˈsʌŋk.stɚ", 0, "ˈsʌŋk.stɚ"],
    ["ˈsʌŋk.stɚd", 0, "ˈsʌŋ.stɚd"],
    ["ˈsʌŋk.tɪt", 0, "ˈsʌŋk.tɪt"],
    ["ˈsʌk.sɪt", 0, "ˈsʌk.sɪt"],
  ])("turn /%s/ at a roll of %d into /%s/", (before, roll, after) => {
    const syllables = readSounds(englishConfig, before);
    dropMedialCoda(root.medialCodaDrops, syllables, 1, () => true, { rand: () => roll, trace: undefined });
    expect(writeSounds(syllables)).toBe(after);
  });

  it("leave a coda whose shorter form is not legal", () => {
    const syllables = readSounds(englishConfig, "ˈsʌŋk.sɪt");
    dropMedialCoda(root.medialCodaDrops, syllables, 1, (coda) => soundsOf(coda) !== "ŋ", { rand: createSeededRng(0), trace: undefined });
    expect(writeSounds(syllables)).toBe("ˈsʌŋk.sɪt");
  });

  it("draw the next onset again for its new neighbor", () => {
    const { word } = findExample(({ trace }) => (trace?.structural.some((event) => event.event === "boundaryDrop" && event.reason === "medial-coda")
      && trace.structural.some(({ event }) => event === "onsetNeighborRedraw")) ?? false, { property: "a medial coda drop", limit: 30_000, options: { morphology: false } });
    const { structural = [] } = word.trace ?? {};
    const dropped = structural.findIndex((event) => event.event === "boundaryDrop" && event.reason === "medial-coda");
    expect(structural[dropped]).toMatchObject({ dropped: "k", coda: "ŋ k" });
    expect(structural[dropped + 1]).toMatchObject({ event: "onsetNeighborRedraw" });
  });

  it("make /ŋk.s/ rare in roots", () => {
    const hasJoin = ({ generateWord }: ReturnType<typeof createGenerator>) => (seed: number) => {
      const syllables = generateWord({ seed, morphology: false }).lexical?.root ?? [];
      return syllables.some(({ coda }, i) => soundsOf(coda) === "ŋ k" && syllables[i + 1]?.onset[0]?.sound === "s");
    };
    const before = Array.from({ length: 5_000 }, (_, i) => 2_604_000 + i)
      .filter(hasJoin(createGenerator({ ...englishConfig, root: { ...root, medialCodaDrops: [] } })));
    expect(before.length).toBeGreaterThan(5);
    expect(before.filter(hasJoin(createGenerator(englishConfig))).length).toBeLessThan(before.length / 4);
  });
});
