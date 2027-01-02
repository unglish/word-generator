import type { LanguageConfig } from "../../config/language.js";
import { createFittedWriter } from "./fitted-writer.js";
import { phonesOf, type Phone, type Writer } from "./writer.js";

/** One fixed spelling for each sound. */
function createDirectWriter(mapping: Readonly<Record<string, string>>): Writer {
  const lettersOf = ({ sound }: Phone): string => {
    if (!Object.hasOwn(mapping, sound)) throw new Error(`spelling.mapping has no letters for /${sound}/.`);
    return mapping[sound];
  };
  return {
    scope: "word",
    write({ syllables, trace }) {
      const phones = phonesOf(syllables);
      const letters = phones.map(lettersOf);
      if (trace) {
        trace.graphemeSelections = phones.map(({ sound, position, syllableIndex }, index) =>
          ({ index, phoneme: sound, position, syllableIndex, weights: [[letters[index], 1]], roll: 0, emitted: letters[index] }));
      }
      return letters;
    },
    couldWrite: (root, words) => words.includes(phonesOf(root).map(lettersOf).join("")),
  };
}

/** A language without `spelling` has no writer. */
export function createWriter({ spelling, phonology }: LanguageConfig): Writer | undefined {
  switch (spelling?.writer) {
  case undefined: return undefined;
  case "direct": return createDirectWriter(spelling.mapping);
  case "fitted-pair-trigram": return createFittedWriter(spelling, phonology.phonemes.map(({ sound }) => sound));
  }
}
