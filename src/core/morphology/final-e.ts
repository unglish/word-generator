import type { FinalERole } from "../../config/language.js";
import type { Phoneme, Syllable } from "../../types.js";

const VOWEL_LETTERS = "aeiouy";
/** Consonant letters that a vowel's own spelling can run through before a final e (`cure`, `awe`). */
const VOWEL_PART_LETTERS: Readonly<Record<string, string>> = { r: "r", w: "w" };

function isVowelLetter(letter: string | undefined): boolean {
  return letter !== undefined && VOWEL_LETTERS.includes(letter);
}

/** A c or g before the final e that spells a sibilant or affricate (`notice`, `change`). */
function softensLetter(letters: string, coda: Phoneme): boolean {
  return /[cg]e$/.test(letters)
    && (coda.mannerOfArticulation === "sibilant" || coda.mannerOfArticulation === "affricate");
}

/**
 * Whether `letter`, just before the final e of an open syllable, belongs to the
 * vowel's letters (`cure`, `awe`, `centre`) rather than spelling the onset (`lare`).
 */
function partOfVowelLetters(letter: string | undefined, syllable: Syllable): boolean {
  const sound = letter === undefined ? undefined : VOWEL_PART_LETTERS[letter];
  return sound !== undefined && syllable.onset.at(-1)?.sound !== sound;
}

/** A hard c or g before `re` (`acre`, `ogre`), which `er` would soften. */
function hardLetterBeforeRe(letters: string, syllable: Syllable): boolean {
  return /[cg]re$/.test(letters) && syllable.onset.at(-1)?.mannerOfArticulation === "stop";
}

/** The final e of a root whose last syllable ends in its vowel. */
function readOpenFinalE(letters: string, syllable: Syllable): FinalERole {
  const before = letters.at(-2);
  if (before === "u") return "silent";
  if (isVowelLetter(before) || !partOfVowelLetters(before, syllable)) return "vowel";
  if (isVowelLetter(letters.at(-3))) return "silent";
  if (before !== "r" || hardLetterBeforeRe(letters, syllable)) return "vowel";
  return "rhotic";
}

/**
 * The role of a root's final written e, read from its last letters and the
 * sounds of its final syllable; undefined when the root does not end in e or
 * its final syllable is unknown. A root that ends in a consonant sound has a
 * silent e, which may soften c or g. In an open final syllable the e is the
 * vowel's own letter, with two exceptions. After `u` it is silent, since the
 * `u` still reads the vowel without it (`argue`, `arguing`). When the vowel's
 * letters run through an r or w before it, it is silent after a vowel letter
 * (`cure`, `owe`) and the e of rhotic `re` after a consonant letter (`centre`).
 */
export function readFinalE(written: string, finalSyllable: Syllable | undefined): FinalERole | undefined {
  const letters = written.toLowerCase();
  if (!finalSyllable || !letters.endsWith("e")) return undefined;
  const coda = finalSyllable.coda.at(-1);
  if (coda) return softensLetter(letters, coda) ? "softening" : "silent";
  return readOpenFinalE(letters, finalSyllable);
}
