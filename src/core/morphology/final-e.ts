import type { FinalERole } from "../../config/language.js";
import type { Phoneme, Syllable } from "../../types.js";

/** The final e of a root whose last syllable ends in its vowel. */
function readOpenFinalE(letters: string, lastOnset: Phoneme | undefined): FinalERole {
  // The u still reads the vowel without the e: *argue*, *arguing*.
  if (letters.endsWith("ue")) return "silent";
  // The vowel's letters can run through an r or w before the e: *cure*, *awe*, *centre*, but not *lare*.
  const partOfVowel = /[rw]e$/.test(letters) && lastOnset?.sound !== letters.at(-2);
  if (!partOfVowel) return "vowel";
  if (/[aeiouy].e$/.test(letters)) return "silent";
  // Writing *er* would soften the hard c or g of *acre* and *ogre*.
  const hardBeforeRe = /[cg]re$/.test(letters) && lastOnset?.mannerOfArticulation === "stop";
  return letters.endsWith("re") && !hardBeforeRe ? "rhotic" : "vowel";
}

/** What a root's final written e does, read from its last letters and its last syllable. */
export function readFinalE(written: string, { onset, coda }: Syllable): FinalERole | undefined {
  const letters = written.toLowerCase();
  if (!letters.endsWith("e")) return undefined;
  const last: Phoneme | undefined = coda.at(-1);
  if (!last) return readOpenFinalE(letters, onset.at(-1));
  return /[cg]e$/.test(letters) && ["sibilant", "affricate"].includes(last.mannerOfArticulation) ? "softening" : "silent";
}
