import type { Phoneme, Syllable } from "../types.js";

/** Copy all scalar fields and explicitly detach structured phoneme metadata. */
export function clonePhoneme(phoneme: Phoneme): Phoneme {
  return { ...phoneme };
}

function clonePhonemeList(list: Phoneme[]): Phoneme[] {
  const len = list.length;
  const out = new Array<Phoneme>(len);
  for (let i = 0; i < len; i++) out[i] = { ...list[i] };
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
