import { expect, it } from "vitest";
import { createSeededRng, generateWord } from "../../src/index.js";
import { VOWELS } from "../corpus/cmu.js";
import protocol from "./protocol.json";
import { loadReference } from "./uci/reference.js";

function sampleLengths(id: "lexicon-bare" | "lexicon-default") {
  const profile = protocol.profiles.find(profile => profile.id === id)!;
  const lengths = new Map<number, number[]>([[1, []], [2, []]]);
  for (const seed of profile.seeds.development) {
    const rand = createSeededRng(seed);
    for (let draw = 0; draw < protocol.wordsPerReplicate; draw++) {
      const word = generateWord({ ...profile.options, rand });
      lengths.get(word.syllables.length)?.push(word.written.clean.length);
    }
  }
  return lengths;
}

function samplingMargin(share: number, minimumSample: number): number {
  return 3 * Math.sqrt(share * (1 - share) / minimumSample);
}

type LengthBin = number | "up to 3";

function binCount(lengths: number[], letters: LengthBin) {
  return lengths.filter(n => letters === "up to 3" ? n <= 3 : n === letters).length;
}

// Keep the fitted share as a bound and allow movement toward the appropriate
// reference. Monosyllable fits use 200k draws from seed 42 per morphology mode.
function checkShare(lengths: number[], minimum: number, letters: LengthBin, reference: number, fitted: number) {
  const count = binCount(lengths, letters);
  const share = count / lengths.length;
  const label = `${letters} letters (${count}/${lengths.length})`;
  const low = Math.min(fitted, reference);
  const high = Math.max(fitted, reference);
  expect.soft(share, label).toBeGreaterThanOrEqual(low - samplingMargin(low, minimum));
  expect.soft(share, label).toBeLessThanOrEqual(high + samplingMargin(high, minimum));
}

async function ordinaryLengths(size: number) {
  const { rows, spellings } = await loadReference();
  return spellings.filter((_, i) => rows[i].filter(phone => VOWELS.has(phone)).length === size)
    .map(word => word.length);
}

it("matches short bare monosyllables and disyllables to audited stems", () => {
  const sample = sampleLengths("lexicon-bare");
  const mono = sample.get(1)!;
  expect(mono.length).toBeGreaterThanOrEqual(10_000);
  // archive/pr-568 mapped-roots.jsonl, one vote per source.spelling with one
  // vowel token. The 3,544 stems exclude inflected forms such as cats and walked.
  checkShare(mono, 10_000, 2, 59 / 3_544, 610 / 43_256);
  checkShare(mono, 10_000, 3, 547 / 3_544, 6_123 / 43_256);
  checkShare(mono, 10_000, "up to 3", 631 / 3_544, 6_745 / 43_256);
  checkShare(mono, 10_000, 4, 1_483 / 3_544, 18_795 / 43_256);

  // The same archive, one vote per source.spelling with two vowel tokens. The
  // fitted shares are the #657 measurements of the delayed two-syllable schedule.
  const disyllables = sample.get(2)!;
  expect(disyllables.length).toBeGreaterThanOrEqual(25_000);
  checkShare(disyllables, 25_000, 3, 19 / 7_583, 0.0013);
  checkShare(disyllables, 25_000, 4, 306 / 7_583, 0.0198);
  checkShare(disyllables, 25_000, 5, 1_235 / 7_583, 0.0962);
});

it("matches finished monosyllables to ordinary CMU spellings including inflections", async () => {
  const mono = sampleLengths("lexicon-default").get(1)!;
  expect(mono.length).toBeGreaterThanOrEqual(6_000);
  const ordinary = await ordinaryLengths(1);
  expect(ordinary).toHaveLength(6_846);
  for (const [letters, expected, fitted] of [[2, 61, 185], [3, 577, 1_879], ["up to 3", 663, 2_067]] as const) {
    const count = binCount(ordinary, letters);
    expect(count).toBe(expected);
    checkShare(mono, 6_000, letters, count / ordinary.length, fitted / 25_700);
  }
});
