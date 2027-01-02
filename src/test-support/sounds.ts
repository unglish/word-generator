import type { Affix, LanguageConfig } from "../config/language.js";
import { createAffixer } from "../core/affixed-word.js";
import { buildPhonology } from "../core/phonology.js";
import type { Syllable } from "../types.js";

/** Read "kə.ˈmɪt" as syllables, using the config's own phonemes. */
export function readSounds({ phonology: { phonemes } }: Pick<LanguageConfig, "phonology">, sounds: string): Syllable[] {
  const longestFirst = [...phonemes].sort((a, b) => b.sound.length - a.sound.length);
  return sounds.split(".").map((text) => {
    const stress = (["ˈ", "ˌ"] as const).find((mark) => text.startsWith(mark));
    const syllable: Syllable = { onset: [], nucleus: [], coda: [], stress };
    for (let rest = text.slice(stress?.length ?? 0); rest;) {
      const phoneme = longestFirst.find(({ sound }) => rest.startsWith(sound));
      if (!phoneme) throw new Error(`No phoneme starts "${rest}" in "${sounds}"`);
      if (phoneme.nucleus !== undefined) syllable.nucleus.push(phoneme);
      else (syllable.nucleus.length ? syllable.coda : syllable.onset).push(phoneme);
      rest = rest.slice(phoneme.sound.length);
    }
    return syllable;
  });
}

/** The syllables as text, such as "kə.ˈmɪt". */
export const writeSounds = (syllables: readonly Syllable[]): string => syllables.map(({ stress = "", onset, nucleus, coda }) =>
  stress + [...onset, ...nucleus, ...coda].map(({ sound }) => sound).join("")).join(".");

/** Join affixes to a root that is already spelled, as the generator does: the word, the root's sounds in it, and all its sounds. */
export function affixJoiner(config: LanguageConfig) {
  const { morphology } = config;
  if (!morphology) throw new Error(`${config.name} has no affixes.`);
  const affixer = createAffixer({ ...morphology, fittedSuffixes: undefined, secondSuffixes: undefined }, buildPhonology(config));
  const named = (affixes: readonly Affix[], written: string | undefined) => {
    const affix = affixes.find((option) => option.written === written);
    if (written !== undefined && !affix) throw new Error(`${config.name} has no affix "${written}".`);
    return affix;
  };
  return (spelled: string, sounds: string, affixes: { prefix?: string; suffix?: string }) => {
    const prefix = named(morphology.prefixes, affixes.prefix);
    const suffix = named(morphology.suffixes, affixes.suffix);
    const template = prefix && suffix ? "both" : prefix ? "prefixed" : "suffixed";
    const stage = { rand: () => 0.5, trace: undefined };
    const word = affixer.affix({ template, prefix, suffix, suffixRoll: 0, secondRoll: 1 }, readSounds(config, sounds), stage, undefined);
    const { rootSyllableStart: start, root, syllables } = word;
    return {
      word: affixer.write(word, spelled).clean, root: writeSounds(syllables.slice(start, start + root.length)), whole: writeSounds(syllables),
    };
  };
}
