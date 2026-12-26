import type { Phoneme, Syllable } from "../types.js";

export function clonePhoneme(phoneme: Phoneme): Phoneme {
  const copy = { ...phoneme };
  if (copy.nucleusWordPosition) copy.nucleusWordPosition = { ...copy.nucleusWordPosition };
  return copy;
}

function clonePhonemeList(list: Phoneme[]): Phoneme[] {
  const len = list.length;
  const out = new Array<Phoneme>(len);
  for (let i = 0; i < len; i++) out[i] = clonePhoneme(list[i]);
  return out;
}

/** Independent structures for lexical composition and surface realization. */
export function cloneSyllables(syllables: readonly Syllable[]): Syllable[] {
  const len = syllables.length;
  const out = new Array<Syllable>(len);
  for (let i = 0; i < len; i++) {
    const syllable = syllables[i];
    out[i] = {
      onset: clonePhonemeList(syllable.onset),
      nucleus: clonePhonemeList(syllable.nucleus),
      coda: clonePhonemeList(syllable.coda),
      stress: syllable.stress,
    };
  }
  return out;
}
