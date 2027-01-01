/**
 * Rules out a word before it is spelled when it cannot be one that a search wants.
 *
 * A wrong yes only costs time, but a wrong no loses the word. So the checks read
 * the affixes from the config and ask the writer about its own letter groups.
 */
import type { Affix, MorphologyConfig } from "../config/language.js";
import type { MorphologyTemplate, Syllable } from "../types.js";
import { BaseSpelling } from "./base-spelling.js";
import type { Writer, WriterInput } from "./writers/registry.js";

/** Each way an affix can be written by itself. */
const spellings = ({ written, allomorphs = [] }: Affix) => [written, ...allomorphs.map((allomorph) => allomorph.written ?? written)];

/** What an affix can be in the finished word: its own spelling rules may change it. */
const finishedSpellings = (affix: Affix) =>
  [...spellings(affix), ...(affix.boundaryTransforms ?? []).flatMap(({ affixWritten }) => affixWritten ?? [])];

/** For each way a suffix can be written, how a word that takes it can end: a second suffix may follow it. */
function wordEndings(suffixes: readonly Affix[], secondSuffixes: MorphologyConfig["secondSuffixes"] = {}): Map<string, readonly string[]> {
  const endings = new Map<string, readonly string[]>();
  for (const first of suffixes) {
    const seconds = suffixes.filter(({ written }) => secondSuffixes[first.written]?.[written]);
    const ends = [first, ...seconds].flatMap(finishedSpellings);
    for (const written of spellings(first)) endings.set(written, [...(endings.get(written) ?? []), ...ends]);
  }
  return endings;
}

export interface WordScreen {
  /** Whether a word with these affixes, whichever they are, could be wanted. */
  readonly allows: Readonly<Record<MorphologyTemplate, boolean>>;
  /** Writes nothing for a root that cannot end up as a wanted word. */
  readonly writer: Writer;
}

export function screenWords(
  words: readonly string[],
  writer: Writer,
  { prefixes, suffixes, secondSuffixes }: Pick<MorphologyConfig, "prefixes" | "suffixes" | "secondSuffixes">,
): WordScreen {
  // A word writer can spell an affix differently from its configured label.
  if (writer.scope === "word" || writer.scope === "none") {
    return { writer, allows: { bare: true, prefixed: true, suffixed: true, both: true } };
  }
  const starts = prefixes.flatMap(finishedSpellings);
  const endings = wordEndings(suffixes, secondSuffixes);
  const anyEnding = [...endings.values()].flat();
  const anyFits = (prefixed: boolean, ends: readonly string[]) => words.some((word) =>
    (!prefixed || starts.some((form) => word.startsWith(form))) && ends.some((form) => word.endsWith(form)));
  const couldSpell = (root: readonly Syllable[]) => writer.couldWrite?.(root, words) ?? true;
  const couldBeWanted = ({ syllables, affixed, prefixed = false, following }: WriterInput) =>
    affixed ? anyFits(prefixed, following ? endings.get(following) ?? anyEnding : [""]) : couldSpell(syllables);
  return {
    allows: {
      bare: true,
      prefixed: anyFits(true, [""]),
      suffixed: anyFits(false, anyEnding),
      both: anyFits(true, anyEnding),
    },
    writer: {
      ...writer,
      write: (input) => couldBeWanted(input)
        ? writer.write(input)
        : { written: { clean: "", hyphenated: "" }, spelling: new BaseSpelling([], false) },
    },
  };
}
