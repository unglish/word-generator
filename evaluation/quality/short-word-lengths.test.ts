import { expect, it } from "vitest";
import { createSeededRng, generateWord } from "../../src/index.js";
import { VOWELS } from "../corpus/cmu.js";
import protocol from "./protocol.json";
import { loadReference } from "./uci/reference.js";

function sampleBareLengths() {
  const profile = protocol.profiles.find(profile => profile.id === "lexicon-bare")!;
  const lengths = new Map<number, number[]>([[1, []], [2, []]]);
  for (const seed of profile.seeds.development) {
    const rand = createSeededRng(seed);
    for (let draw = 0; draw < protocol.wordsPerReplicate; draw++) {
      const word = generateWord({ morphology: false, rand });
      lengths.get(word.syllables.length)?.push(word.written.clean.length);
    }
  }
  return lengths;
}

function samplingMargin(share: number, minimumSample: number): number {
  return 3 * Math.sqrt(share * (1 - share) / minimumSample);
}

it("keeps short bare words within the fitted and ordinary CMU spelling bounds", async () => {
  // One vote per CMU/SCOWL surface spelling through size 60, including homophones.
  const { rows, spellings } = await loadReference();
  const syllables = rows.map(row => row.filter(phone => VOWELS.has(phone)).length);
  const sample = sampleBareLengths();

  // Allow movement from the fitted share toward the dictionary in either direction.
  // Fitted shares use 100k draws per stream for monosyllables (#561, #619)
  // and 50k per stream for disyllables, all on the five development streams.
  const groups = [
    { size: 1, minimum: 10_000, referenceSize: 6_846, bins: [
      { label: "two letters", matches: (n: number) => n === 2, fitted: 0.0029, cmuCount: 61 },
      { label: "three letters", matches: (n: number) => n === 3, fitted: 0.0678, cmuCount: 577 },
      { label: "at most three letters", matches: (n: number) => n <= 3, fitted: 0.0713, cmuCount: 663 },
    ] },
    { size: 2, minimum: 25_000, referenceSize: 17_195, bins: [
      { label: "three letters", matches: (n: number) => n === 3, fitted: 0.0013, cmuCount: 20 },
      { label: "four letters", matches: (n: number) => n === 4, fitted: 0.0198, cmuCount: 334 },
      { label: "five letters", matches: (n: number) => n === 5, fitted: 0.0962, cmuCount: 1660 },
    ] },
  ];
  for (const { size, minimum, referenceSize, bins } of groups) {
    const cmu = spellings.filter((_, index) => syllables[index] === size);
    expect(cmu).toHaveLength(referenceSize);
    const generated = sample.get(size)!;
    expect(generated.length).toBeGreaterThanOrEqual(minimum);
    for (const bin of bins) {
      const referenceCount = cmu.filter(word => bin.matches(word.length)).length;
      expect(referenceCount, bin.label).toBe(bin.cmuCount);
      const reference = referenceCount / cmu.length;
      const count = generated.filter(bin.matches).length;
      const share = count / generated.length;
      const label = `${size}-syllable words, ${bin.label} (${count}/${generated.length})`;
      const low = Math.min(bin.fitted, reference);
      const high = Math.max(bin.fitted, reference);
      expect.soft(share, label).toBeGreaterThanOrEqual(low - samplingMargin(low, minimum));
      expect.soft(share, label).toBeLessThanOrEqual(high + samplingMargin(high, minimum));
    }
  }
});
