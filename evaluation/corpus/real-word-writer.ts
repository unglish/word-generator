import type { LanguageConfig } from "../../src/config/language.js";
import "../../src/core/writers/builtin.js";
import { createWriterFromLanguage } from "../../src/core/writers/registry.js";
import type { Syllable } from "../../src/types.js";
import type { RNG } from "../../src/utils/random.js";

/** Spells one bare root from its syllables and returns the clean spelling in lower case. */
export type RootSpeller = (syllables: Syllable[], rand: RNG) => string;

/**
 * The real-word scorer's only call into the writer. It builds the writer the
 * config names through the writer seam (`docs/writer-seam.md`) and spells a
 * root the way the generator spells a bare lexical root, without root
 * selection, medial onset doubling, gap spellings, affixes or the root rime
 * check.
 */
export function createRootSpeller(config: LanguageConfig): RootSpeller {
  const { write } = createWriterFromLanguage(config);
  return (root, rand) => {
    // Copy the slots so a writer edit cannot leak into the next replicate.
    const syllables = root.map(syllable => ({ ...syllable, onset: [...syllable.onset], nucleus: [...syllable.nucleus], coda: [...syllable.coda] }));
    const word = { syllables, written: { clean: "", hyphenated: "" }, pronunciation: "" };
    write({ rand, word, syllableCount: syllables.length, currSyllableIndex: 0 }, { kind: "lexical-root", wordSyllableStart: 0 });
    return word.written.clean.toLowerCase();
  };
}
