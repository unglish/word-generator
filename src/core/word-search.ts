/**
 * Rules out a word before it is spelled when it cannot be one that a search wants.
 * A wrong yes only costs time, but a wrong no loses the word.
 */
import type { Affix, MorphologyConfig } from "../config/language.js";
import type { MorphologyTemplate, Syllable } from "../types.js";
import type { Writer } from "./writers/writer.js";

/** Each way an affix can be written by itself, and after its own spelling rules. */
const spellings = ({ written, allomorphs = [], boundaryTransforms = [] }: Affix): string[] =>
  [written, ...allomorphs.map((form) => form.written), ...boundaryTransforms.flatMap(({ affixWritten }) => affixWritten ?? [])];

export interface WordScreen {
  /** Whether a word with these affixes, whichever they are, could be wanted. */
  readonly allowsTemplate: (template: MorphologyTemplate) => boolean;
  /** Whether a word with these affixes on this root could be wanted. */
  readonly allowsRoot: (root: readonly Syllable[], prefix: Affix | undefined, suffix: Affix | undefined) => boolean;
}

/** Rules nothing out. */
export const EVERY_WORD: WordScreen = { allowsTemplate: () => true, allowsRoot: () => true };

export function screenWords(words: readonly string[], writer: Writer | undefined, { prefixes, suffixes, secondSuffixes = {} }: Pick<MorphologyConfig, "prefixes" | "suffixes" | "secondSuffixes">): WordScreen {
  // A word writer spells an affix by its sounds, which its configured spelling may not match.
  if (writer?.scope !== "root") return EVERY_WORD;
  const endings = new Map(suffixes.map((first) =>
    [first, [first, ...suffixes.filter(({ written }) => secondSuffixes[first.written]?.[written])].flatMap(spellings)]));
  const fits = (starts: readonly string[], ends: readonly string[]) =>
    words.some((word) => starts.some((form) => word.startsWith(form)) && ends.some((form) => word.endsWith(form)));
  const anyStart = prefixes.flatMap(spellings);
  const anyEnd = [...endings.values()].flat();
  return {
    allowsTemplate: (template) => template === "bare"
      || fits(template === "suffixed" ? [""] : anyStart, template === "prefixed" ? [""] : anyEnd),
    allowsRoot: (root, prefix, suffix) => prefix || suffix
      ? fits(prefix ? spellings(prefix) : [""], suffix ? endings.get(suffix) ?? [] : [""]) : writer.couldWrite(root, words),
  };
}
