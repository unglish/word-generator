import { describe, expect, it } from "vitest";
import { britishEnglishConfig } from "./config/british-english.js";
import { createGenerator, generateWords } from "./index.js";
import { packWords, unpackWords, type WordBatch } from "./parallel-words.js";
import type { Phoneme, Syllable, Word } from "./types.js";

/** Packs, copies between threads the way a worker reply does, and unpacks. */
function roundTrip(words: Word[]): { packed: WordBatch["packed"]; words: Word[] } {
  const batch = structuredClone(packWords(words));
  const out: Word[] = [];
  unpackWords(batch, out, 0);
  return { packed: batch.packed, words: out };
}

const syllablesOf = ({ syllables, lexical }: Word): Syllable[] =>
  [...syllables, ...lexical!.root, ...lexical!.syllables];
const phonemesOf = (word: Word): Phoneme[] =>
  syllablesOf(word).flatMap(({ onset, nucleus, coda }) => [...onset, ...nucleus, ...coda]);

/** One generated word, safe to edit. */
const sampleWord = (): Word => structuredClone(generateWords(1, { seed: 5 })[0]);

describe("packed words", () => {
  it("come back equal, with their fields in the same order", () => {
    const words = [
      ...generateWords(2_000, { seed: 11 }),
      ...generateWords(200, { seed: 12, syllableCount: 7 }),
      ...generateWords(200, { seed: 13, morphology: false }),
      ...createGenerator(britishEnglishConfig).generateWords(500, { seed: 14 }),
    ];
    const trip = roundTrip(words);
    expect(trip.packed).toBe(true);
    expect(trip.words).toStrictEqual(words);
    expect(JSON.stringify(trip.words)).toBe(JSON.stringify(words));
  });

  it("share no syllable, sound list or phoneme with each other or within themselves", () => {
    const { words } = roundTrip(generateWords(500, { seed: 14 }));
    const parts = words.flatMap((word) => [
      word.syllables, word.written, word.lexical, word.lexical!.root, word.lexical!.syllables,
      ...syllablesOf(word).flatMap((syllable) => [syllable, syllable.onset, syllable.nucleus, syllable.coda]),
      ...phonemesOf(word),
    ]);
    expect(new Set(parts).size).toBe(parts.length);
  });

  it("keep two versions of one sound apart", () => {
    const word = sampleWord();
    const [first] = phonemesOf(word);
    word.syllables[0].coda = [{ ...first, aspirated: true }, { ...first, aspirated: undefined }, { ...first, onset: 0.123 }];
    const trip = roundTrip([word]);
    expect(trip.packed).toBe(true);
    expect(trip.words).toStrictEqual([word]);
  });

  it("send a sound once when every word has its own copy", () => {
    const word = sampleWord();
    phonemesOf(word)[0].nucleusWordPosition = { initial: 0, medial: 1, final: 0 };
    const copies = Array.from({ length: 300 }, () => structuredClone(word));
    const trip = roundTrip(copies);
    expect(trip.packed).toBe(true);
    expect(trip.words).toStrictEqual(copies);
  });

  it("keep empty text and letters outside a to z", () => {
    const word = sampleWord();
    word.written = { clean: "naïve🙂-ʃ\n", hyphenated: "" };
    const trip = roundTrip([word, sampleWord(), word]);
    expect(trip.packed).toBe(true);
    expect(trip.words).toStrictEqual([word, sampleWord(), word]);
  });

  it.each<[string, (word: Word) => void]>([
    ["a NUL in its spelling", (word) => { word.written.clean = "a\0b"; }],
    ["no lexical form", (word) => { delete word.lexical; }],
    ["a stress outside the type", (word) => { word.syllables[0].stress = "'" as Syllable["stress"]; }],
    ["more syllables than a byte can count", (word) => { word.syllables = new Array<Syllable>(300).fill(word.syllables[0]); }],
  ])("send a batch as it is when a word has %s", (_, change) => {
    const word = sampleWord();
    change(word);
    const words = [sampleWord(), word];
    const trip = roundTrip(words);
    expect(trip.packed).toBe(false);
    expect(trip.words).toStrictEqual(words);
  });

  it("send traced words as they are", () => {
    const words = generateWords(20, { seed: 15, trace: true });
    const trip = roundTrip(words);
    expect(trip.packed).toBe(false);
    expect(trip.words).toStrictEqual(words);
  });
});
