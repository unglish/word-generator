/** What every writer does: give letters to each sound of a root or a word. */
import { SEGMENTS, type Segment, type Syllable, type WrittenForm } from "../../types.js";
import type { RNG } from "../../utils/random.js";
import type { WordTrace } from "../trace.js";

/** One sound to spell, and where it stands. */
export interface Phone {
  readonly sound: string;
  readonly position: Segment;
  readonly syllableIndex: number;
}

export const phonesOf = (syllables: readonly Syllable[]): readonly Phone[] => syllables.flatMap((syllable, syllableIndex) =>
  SEGMENTS.flatMap((position) => syllable[position].map(({ sound }) => ({ sound, position, syllableIndex }))));

export interface WriterInput {
  readonly syllables: readonly Syllable[];
  readonly rand: RNG;
  readonly trace: WordTrace | undefined;
  readonly prefixed: boolean;
  readonly suffixed: boolean;
  /** Whether the root has as many sounds as planned. Only such a root gets a spelling that needs a second look. */
  readonly onTarget: boolean;
}

export interface Writer {
  /** A root writer leaves affixes to their own spellings. A word writer spells the whole word by its sounds. */
  readonly scope: "root" | "word";
  /** The letters of each sound. A group that spells two sounds leaves the second without letters. */
  readonly write: (input: WriterInput) => readonly string[];
  /** Whether this root could be spelled as one of `words`. It may say yes by mistake, but never no. */
  readonly couldWrite: (root: readonly Syllable[], words: readonly string[]) => boolean;
}

export function joinLetters(syllables: readonly Syllable[], letters: readonly string[]): WrittenForm {
  const parts = syllables.map(() => "");
  phonesOf(syllables).forEach(({ syllableIndex }, i) => { parts[syllableIndex] += letters[i]; });
  return { clean: parts.join(""), hyphenated: parts.join("&shy;") };
}
