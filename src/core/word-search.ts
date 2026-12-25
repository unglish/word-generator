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

/** For each way an affix can be written, what it can be in the finished word: its own spelling rules may change it. */
function finishedForms(affixes: readonly Affix[]): Map<string, readonly string[]> {
  const forms = new Map<string, readonly string[]>();
  for (const { written, allomorphs = [], boundaryTransforms = [] } of affixes) {
    const changed = boundaryTransforms.flatMap(({ affixWritten }) => affixWritten ?? []);
    for (const form of [written, ...allomorphs.map((allomorph) => allomorph.written ?? written)]) {
      forms.set(form, [...(forms.get(form) ?? []), form, ...changed]);
    }
  }
  return forms;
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
  { prefixes, suffixes }: Pick<MorphologyConfig, "prefixes" | "suffixes">,
): WordScreen {
  const starts = [...finishedForms(prefixes).values()].flat();
  const endings = finishedForms(suffixes);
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
