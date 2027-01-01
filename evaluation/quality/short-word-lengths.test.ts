import { expect, it } from "vitest";
import { createSeededRng, generateWord } from "../../src/index.js";
import { VOWELS } from "../corpus/cmu.js";
import { loadReference } from "./uci/reference.js";

const DRAWS = 24_000;

/** Words that must have a one-syllable root have the same lengths as the short words of an ordinary sample, and take a fraction of the time. */
function monosyllableLengths(morphology: boolean) {
  const rand = createSeededRng(450);
  const lengths: number[] = [];
  for (let draw = 0; draw < DRAWS; draw++) {
    const word = generateWord({ morphology, syllableCount: 1, rand });
    // An affix can add a syllable to the root's one.
    if (word.syllables.length === 1) lengths.push(word.written.clean.length);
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

async function ordinaryMonosyllableLengths() {
  const { rows, spellings } = await loadReference();
  return spellings.filter((_, i) => rows[i].filter(phone => VOWELS.has(phone)).length === 1)
    .map(word => word.length);
}

it("matches short bare monosyllables to audited stems", () => {
  const mono = monosyllableLengths(false);
  expect(mono.length).toBeGreaterThanOrEqual(24_000);
  // archive/pr-568 mapped-roots.jsonl, one vote per source.spelling with one
  // vowel token. The 3,544 stems exclude inflected forms such as cats and walked.
  // Fitted shares measured after coda-length nucleus conditioning (#484, #671).
  checkShare(mono, 24_000, 2, 59 / 3_544, 664 / 43_256);
  checkShare(mono, 24_000, 3, 547 / 3_544, 6_507 / 43_256);
  checkShare(mono, 24_000, "up to 3", 631 / 3_544, 7_178 / 43_256);
  checkShare(mono, 24_000, 4, 1_483 / 3_544, 18_672 / 43_256);
});

it("matches finished monosyllables to ordinary CMU spellings including inflections", async () => {
  const mono = monosyllableLengths(true);
  expect(mono.length).toBeGreaterThanOrEqual(12_000);
  const ordinary = await ordinaryMonosyllableLengths();
  expect(ordinary).toHaveLength(6_846);
  for (const [letters, expected, fitted] of [[2, 61, 185], [3, 577, 1_879], ["up to 3", 663, 2_067]] as const) {
    const count = binCount(ordinary, letters);
    expect(count).toBe(expected);
    checkShare(mono, 12_000, letters, count / ordinary.length, fitted / 25_700);
  }
});
