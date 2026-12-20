import type { Phoneme, Syllable } from "../types.js";

/** Copy all scalar fields and explicitly detach structured phoneme metadata. */
export function clonePhoneme(phoneme: Phoneme): Phoneme {
  return { ...phoneme };
}

/** Independent structures for lexical composition and surface realization. */
export function cloneSyllables(syllables: Syllable[]): Syllable[] {
  return syllables.map(syllable => ({
    onset: syllable.onset.map(clonePhoneme),
    nucleus: syllable.nucleus.map(clonePhoneme),
    coda: syllable.coda.map(clonePhoneme),
    stress: syllable.stress,
  }));
}
