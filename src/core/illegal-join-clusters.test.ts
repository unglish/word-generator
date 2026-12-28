import { describe, expect, it } from "vitest";
import { createSeededRng, englishConfig, generateWord } from "../index.js";
import { expandClusterConstraintBans } from "../config/language.js";
import type { Syllable } from "../types.js";
import { ipaToArpabet } from "../phonotactic/ipa-to-arpabet.js";
import { findExample } from "../test-support/find-example.js";
import { syllabify, type SoundSyllable } from "../../evaluation/review/wordlikeness/model.js";
import cmuReference from "../../evaluation/review/wordlikeness/artifacts/reference-v1.json";

/** Each matching coda→onset pair at a syllable boundary. */
function matchingJoins(
  syllables: readonly Syllable[],
  pairs: ReadonlySet<string>,
): string[] {
  const found: string[] = [];
  for (let i = 0; i < syllables.length - 1; i++) {
    const coda = syllables[i].coda.at(-1)?.sound;
    const onset = syllables[i + 1].onset[0]?.sound;
    if (!coda || !onset) continue;
    const key = `${coda}|${onset}`;
    if (pairs.has(key)) found.push(key);
  }
  return found;
}

// A root may not put these sounds before /h/, because the spelling would read as
// one sound. English has the join only after a prefix or another word (#514).
it("keeps a mis-, dis- or out- prefix before a root /h/", () => {
  const prefixes = new Set(["mis", "dis", "out"]);
  const { word } = findExample(
    (candidate) => prefixes.has(candidate.trace!.morphology?.prefix ?? "")
      && candidate.lexical!.root[0].onset[0]?.sound === "h",
    { property: "mis-, dis- or out- before a root /h/", options: { morphology: true }, limit: 20_000 },
  );
  expect(word.written.clean.startsWith(`${word.trace!.morphology!.prefix}h`)).toBe(true);
});

const cmuOnsets = new Set(cmuReference.model.initial_onsets);

function parseReferenceSyllables(syllables: readonly Syllable[]): SoundSyllable[] {
  const tokens = syllables.flatMap(({ onset, nucleus, coda }) => [
    ...onset.map((phoneme) => ipaToArpabet(phoneme.sound)!),
    ...nucleus.map((phoneme) => `${ipaToArpabet(phoneme.sound)}0`),
    ...coda.map((phoneme) => ipaToArpabet(phoneme.sound)!),
  ]);
  return syllabify(tokens, cmuOnsets);
}

function hasCodaBeforeOnset(syllables: readonly SoundSyllable[], sound: string): boolean {
  return syllables.some((syllable, index) =>
    syllable.coda.at(-1) === sound && Boolean(syllables[index + 1]?.onset.length),
  );
}

// Rates per included entry in the audited Phase 2 root population, using the
// wordlikeness model's maximal-onset parser. Root lengths 5 and up are pooled.
const rootSibilantJunctionRates = [
  { S: 0, Z: 0 },
  { S: 73 / 15644, Z: 29 / 15644 },
  { S: 55 / 9152, Z: 14 / 9152 },
  { S: 24 / 4450, Z: 8 / 4450 },
  { S: 6 / 1802, Z: 1 / 1802 },
] as const;

describe("root boundary voicing restrictions (#485, #496)", () => {
  const licensedJunctions = new Set(["n|z", "l|v", "g|z", "s|t", "s|k"]);
  const banned = new Set([
    "p|z", "t|z", "k|v", "t|v", "p|dʒ", "θ|d", "m|dʒ",
    "z|p", "z|t", "z|k",
    ...expandClusterConstraintBans(englishConfig.phonology).map(([coda, onset]) => `${coda}|${onset}`),
  ]);

  it("clears banned root junctions and retains English exceptions", () => {
    const count = 20_000;
    const rand = createSeededRng(20261121);
    const reached = new Set<string>();
    let medialSp = false;
    const sibilants = ["S", "Z"] as const;
    const actual = { S: 0, Z: 0 };
    const expected = { S: 0, Z: 0 };
    let attempts = 0;

    for (let i = 0; i < count; i++) {
      const word = generateWord({ rand, trace: true });
      const root = word.lexical!.root;
      expect(matchingJoins(root, banned), word.written.clean).toEqual([]);
      for (const { coda } of root) {
        for (let j = 1; j < coda.length; j++) {
          expect(coda[j].sound, word.written.clean).not.toBe(coda[j - 1].sound);
        }
      }
      for (const pair of matchingJoins(root, licensedJunctions)) reached.add(pair);
      // The reference parses medial /sp/ as a single onset.
      if (!medialSp) {
        const first = word.lexical!.rootSyllableStart;
        const surfaceRoot = word.syllables.slice(first, first + root.length);
        medialSp = surfaceRoot.some((syllable, i) => i > 0 && (
          (syllable.onset[0]?.sound === "s" && syllable.onset[1]?.sound === "p") ||
          (surfaceRoot[i - 1].coda.at(-1)?.sound === "s" && syllable.onset[0]?.sound === "p")
        ));
      }
      const parsed = parseReferenceSyllables(root);
      const rates = rootSibilantJunctionRates[Math.min(parsed.length, rootSibilantJunctionRates.length) - 1];
      for (const sound of sibilants) {
        actual[sound] += Number(hasCodaBeforeOnset(parsed, sound));
        expected[sound] += rates[sound];
      }
      attempts += word.trace!.selection!.attemptsExecuted;
    }

    expect(banned.has("s|p")).toBe(false);
    expect(medialSp).toBe(true);
    expect(reached).toEqual(licensedJunctions);
    expect(attempts / count).toBeLessThan(3);
    for (const sound of sibilants) {
      const ratio = actual[sound] / expected[sound];
      expect(ratio, `/${sound.toLowerCase()}/ to root reference ratio`).toBeGreaterThanOrEqual(0.5);
      expect(ratio, `/${sound.toLowerCase()}/ to root reference ratio`).toBeLessThanOrEqual(2);
    }
  });
});

// Audited CMU root ledger, counting one hit per entry for each single-phone
// coda → single-phone onset join. Root lengths of five and up are pooled.
const rootStopJunctionReference: readonly {
  words: number;
  hits: Readonly<Record<string, number>>;
}[] = [
  { words: 11622, hits: {} },
  { words: 15644, hits: { "M|T": 4, "T|P": 9, "D|G": 3, "M|D": 3, "N|P": 15,
    "T|K": 14, "N|K": 32, "N|G": 9, "NG|K": 97, "NG|G": 101 } },
  { words: 9152, hits: { "M|T": 4, "T|P": 3, "M|D": 1, "N|P": 9,
    "T|K": 4, "N|K": 36, "N|G": 6, "NG|K": 31, "NG|G": 42 } },
  { words: 4450, hits: { "N|P": 3, "N|K": 39, "N|G": 1, "NG|K": 13, "NG|G": 9 } },
  { words: 1802, hits: { "N|P": 1, "N|K": 17, "N|G": 2, "NG|K": 7 } },
];

/**
 * Accepted count range for a join that English would produce `expected`
 * times. A count fails only when it lies more than three Poisson standard
 * deviations outside half to double the English rate. The slack therefore
 * grows with the count, unlike a fixed one. Pairs that English produces fewer
 * than about 18 times have no effective floor at this sample size.
 */
function englishRateCountRange(expected: number): { min: number; max: number } {
  const low = expected / 2;
  const high = expected * 2;
  return { min: low - 3 * Math.sqrt(low), max: high + 3 * Math.sqrt(high) };
}

it("samples root stop junctions near the audited English rates (#499, #540)", () => {
  const pairs = new Set(Object.keys(rootStopJunctionReference[1].hits));
  const observed = new Map<string, number>();
  const lengths = rootStopJunctionReference.map(() => 0);
  const rand = createSeededRng(20261123);

  for (let i = 0; i < 40_000; i++) {
    const { lexical } = generateWord({ rand, trace: true });
    const parsed = parseReferenceSyllables(lexical!.root);
    lengths[Math.min(parsed.length, lengths.length) - 1]++;

    const joins = new Set<string>();
    for (let j = 1; j < parsed.length; j++) {
      const { coda } = parsed[j - 1];
      const { onset } = parsed[j];
      if (coda.length === 1 && onset.length === 1) joins.add(`${coda[0]}|${onset[0]}`);
    }
    for (const pair of joins) {
      if (pairs.has(pair)) observed.set(pair, (observed.get(pair) ?? 0) + 1);
    }
  }

  for (const pair of pairs) {
    const expected = rootStopJunctionReference.reduce((sum, { words, hits }, index) =>
      sum + lengths[index] * (hits[pair] ?? 0) / words, 0);
    // N|K runs at about 67% of the reference and N|G at about 53% (#670). Most
    // reference hits are prefixed words (encamp, engulf), and a generated
    // prefix is not part of the root this counts.
    const count = observed.get(pair) ?? 0;
    const { min, max } = englishRateCountRange(expected);
    const label = `${pair}, expected about ${expected.toFixed(1)}`;
    expect.soft(count, label).toBeGreaterThanOrEqual(min);
    expect.soft(count, label).toBeLessThanOrEqual(max);
  }
});
