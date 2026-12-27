import { clonePhoneme } from "./core/lexical.js";
import type { PackedCompactBatch } from "./parallel-worker.js";
import type { LexicalForm, Phoneme, Syllable, Word, WrittenForm } from "./types.js";

/**
 * Untraced words, packed for the trip between threads.
 *
 * Copying full words between threads is slow because each holds dozens of
 * objects. A batch has only a few dozen distinct phonemes, so this sends each
 * one once. `shapes` lists every word's syllables as indexes into them.
 */
export interface PackedWordBatch extends PackedCompactBatch {
  phonemes: Phoneme[];
  shapes: Uint8Array;
}

export type WordBatch = PackedWordBatch | { packed: false; items: Word[] };

/** Requires every field, so adding one to a word type fails to compile here until it is packed. */
type EveryField<T> = { [K in keyof Required<T>]: T[K] };

const STRESSES = [undefined, "ˈ", "ˌ"] as const satisfies readonly Syllable["stress"][];

/** Same fields and values in the same order, so a copy of one can stand in for the other. */
function sameFields(a: object, b: object): boolean {
  const keys = Object.keys(a) as (keyof typeof a)[];
  const otherKeys = Object.keys(b);
  if (keys.length !== otherKeys.length) return false;
  for (let i = 0; i < keys.length; i++) {
    if (keys[i] !== otherKeys[i] || !sameValue(a[keys[i]], b[keys[i]])) return false;
  }
  return true;
}

const sameValue = (a: unknown, b: unknown): boolean => a === b
  || (typeof a === "object" && typeof b === "object" && a !== null && b !== null && sameFields(a, b));

/** Packs a batch. Words with a trace, a NUL or a number too big for a byte are sent as they are. */
export function packWords(words: Word[]): WordBatch {
  const asTheyAre: WordBatch = { packed: false, items: words };
  const phonemes: Phoneme[] = [];
  const indexesBySound = new Map<string, number[]>();
  const shapes: number[] = [];

  const indexOf = (phoneme: Phoneme): number => {
    let indexes = indexesBySound.get(phoneme.sound);
    if (!indexes) indexesBySound.set(phoneme.sound, indexes = []);
    for (const index of indexes) {
      if (sameFields(phonemes[index], phoneme)) return index;
    }
    const index = phonemes.push(phoneme) - 1;
    indexes.push(index);
    return index;
  };
  const packPhonemes = (list: Phoneme[]): void => {
    shapes.push(list.length);
    for (const phoneme of list) shapes.push(indexOf(phoneme));
  };
  const packSyllables = (syllables: Syllable[]): void => {
    shapes.push(syllables.length);
    for (const { onset, nucleus, coda, stress } of syllables) {
      packPhonemes(onset);
      packPhonemes(nucleus);
      packPhonemes(coda);
      shapes.push(STRESSES.indexOf(stress));
    }
  };

  const clean: string[] = [];
  const hyphenated: string[] = [];
  const pronunciation: string[] = [];
  for (const word of words) {
    const { syllables, lexical, written } = word;
    if (word.trace || !lexical) return asTheyAre;
    if ([written.clean, written.hyphenated, word.pronunciation].some((text) => text.includes("\0"))) return asTheyAre;
    clean.push(written.clean);
    hyphenated.push(written.hyphenated);
    pronunciation.push(word.pronunciation);
    packSyllables(syllables);
    packSyllables(lexical.root);
    packSyllables(lexical.syllables);
    shapes.push(lexical.rootSyllableStart);
  }
  const bytes = Uint8Array.from(shapes);
  if (bytes.some((byte, i) => byte !== shapes[i])) return asTheyAre;
  return {
    packed: true,
    clean: clean.join("\0"),
    hyphenated: hyphenated.join("\0"),
    pronunciation: pronunciation.join("\0"),
    phonemes,
    shapes: bytes,
  };
}

/** Writes a batch into `out` from `start`. Every word gets its own syllables and phonemes. */
export function unpackWords(batch: WordBatch, out: Word[], start: number): void {
  if (!batch.packed) {
    for (let i = 0; i < batch.items.length; i++) out[start + i] = batch.items[i];
    return;
  }
  const { phonemes, shapes } = batch;
  let at = 0;
  const unpackPhonemes = (): Phoneme[] => {
    const list = new Array<Phoneme>(shapes[at++]);
    for (let i = 0; i < list.length; i++) list[i] = clonePhoneme(phonemes[shapes[at++]]);
    return list;
  };
  const unpackSyllables = (): Syllable[] => {
    const syllables = new Array<Syllable>(shapes[at++]);
    for (let i = 0; i < syllables.length; i++) {
      syllables[i] = {
        onset: unpackPhonemes(),
        nucleus: unpackPhonemes(),
        coda: unpackPhonemes(),
        stress: STRESSES[shapes[at++]],
      } satisfies EveryField<Syllable>;
    }
    return syllables;
  };

  const clean = batch.clean.split("\0");
  const hyphenated = batch.hyphenated.split("\0");
  const pronunciation = batch.pronunciation.split("\0");
  for (let i = 0; i < clean.length; i++) {
    out[start + i] = {
      syllables: unpackSyllables(),
      pronunciation: pronunciation[i],
      written: { clean: clean[i], hyphenated: hyphenated[i] } satisfies EveryField<WrittenForm>,
      lexical: {
        root: unpackSyllables(),
        syllables: unpackSyllables(),
        rootSyllableStart: shapes[at++],
      } satisfies EveryField<LexicalForm>,
    } satisfies EveryField<Omit<Word, "trace">>;
  }
}
