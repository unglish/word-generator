import { expect, it } from "vitest";
import { createSeededRng, generateWord } from "../../src/index.js";
import { VOWELS } from "../corpus/cmu.js";
import protocol from "./protocol.json";
import { loadReference } from "./uci/reference.js";

const minimumMonosyllables = 10_000;

function sampleBareMonosyllableLengths(): number[] {
  const profile = protocol.profiles.find(profile => profile.id === "lexicon-bare")!;
  const lengths: number[] = [];
  for (const seed of profile.seeds.development) {
    const rand = createSeededRng(seed);
    for (let draw = 0; draw < protocol.wordsPerReplicate; draw++) {
      const word = generateWord({ morphology: false, rand });
      if (word.syllables.length === 1) lengths.push(word.written.clean.length);
    }
  }
  return lengths;
}

// At the minimum sample size this binomial standard error covers the observed
// standard deviation across ten 50,000-draw blocks of the five development streams.
function samplingMargin(share: number): number {
  return 3 * Math.sqrt(share * (1 - share) / minimumMonosyllables);
}

it("keeps short bare lexicon monosyllables within the fitted and ordinary CMU spelling bounds", async () => {
  // One vote per CMU/SCOWL surface spelling through size 60, including homophones.
  // Of 45,904 aligned first pronunciations, 6,846 have exactly one vowel phone.
  const { rows, spellings } = await loadReference();
  const cmu = spellings.filter((_, index) => rows[index].filter(phone => VOWELS.has(phone)).length === 1);
  expect(cmu).toHaveLength(6_846);
  const generated = sampleBareMonosyllableLengths();
  expect(generated.length).toBeGreaterThanOrEqual(minimumMonosyllables);

  // Lower endpoints use the default generator's pooled shares over 500,000 draws
  // (#561). With the pair trigram as English's writer (#604 W6) the 107,745
  // monosyllables gave 127, 3,121 and 3,248; legacy gave 0.81%, 5.10% and 5.91%.
  // Upper endpoints allow the generator to reach the ordinary dictionary share.
  const bins = [
    { label: "two letters", matches: (n: number) => n === 2, fitted: 0.0012, cmuCount: 61 },
    { label: "three letters", matches: (n: number) => n === 3, fitted: 0.0290, cmuCount: 577 },
    { label: "at most three letters", matches: (n: number) => n <= 3, fitted: 0.0301, cmuCount: 663 },
  ];
  for (const bin of bins) {
    const referenceCount = cmu.filter(word => bin.matches(word.length)).length;
    expect(referenceCount, bin.label).toBe(bin.cmuCount);
    const reference = referenceCount / cmu.length;
    const count = generated.filter(bin.matches).length;
    const share = count / generated.length;
    const label = `${bin.label} (${count}/${generated.length})`;
    expect.soft(share, label).toBeGreaterThanOrEqual(bin.fitted - samplingMargin(bin.fitted));
    expect.soft(share, label).toBeLessThanOrEqual(reference + samplingMargin(reference));
  }
});
