import type { LanguageConfig } from "../../src/config/language.js";
import { createWrittenFormGenerator } from "../../src/core/write.js";
import type { Syllable } from "../../src/types.js";
import type { RNG } from "../../src/utils/random.js";

/** Spells one bare root from its syllables and returns the clean spelling in lower case. */
export type RootSpeller = (syllables: Syllable[], rand: RNG) => string;

/**
 * The real-word scorer's only call into the writer. It spells a root the way
 * the generator spells a bare lexical root, without root selection, medial
 * onset doubling, affixes or the root rime check.
 *
 * Once the W1 seam (#604) lands, replace `createWrittenFormGenerator(config)`
 * with `createWriterFromLanguage(config).write`. Nothing else changes.
 */
export function createRootSpeller(config: LanguageConfig): RootSpeller {
  const write = createWrittenFormGenerator(config);
  return (root, rand) => {
    // Copy the slots so a writer edit cannot leak into the next replicate.
    const syllables = root.map(syllable => ({ ...syllable, onset: [...syllable.onset], nucleus: [...syllable.nucleus], coda: [...syllable.coda] }));
    const word = { syllables, written: { clean: "", hyphenated: "" }, pronunciation: "" };
    write({ rand, word, syllableCount: syllables.length, currSyllableIndex: 0 }, { kind: "lexical-root", wordSyllableStart: 0 });
    return word.written.clean.toLowerCase();
  };
}
