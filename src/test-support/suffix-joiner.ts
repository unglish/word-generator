import type { LanguageConfig } from "../config/language.js";
import { buildRuntime } from "../core/generate.js";
import { applyMorphology } from "../core/morphology/attach.js";
import type { Syllable, WordGenerationContext } from "../types.js";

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

/** The syllables as text, with only the main stress marked. */
const writeSounds = (syllables: Syllable[]) => syllables.map(({ stress, onset, nucleus, coda }) =>
  (stress === "ˈ" ? stress : "") + [...onset, ...nucleus, ...coda].map(({ sound }) => sound).join("")).join(".");

/** Join a root to one of the config's suffixes as the generator does: the word, the root's sounds in it, and all its sounds. */
export function suffixJoiner(config: LanguageConfig) {
  const runtime = buildRuntime(config);
  return (root: string, sounds: string, suffixWritten: string) => {
    const suffix = config.morphology!.suffixes.find(({ written }) => written === suffixWritten)!;
    const syllables = readSounds(config, sounds);
    const context: WordGenerationContext = {
      word: { syllables, written: { clean: root, hyphenated: root }, pronunciation: "" },
      syllableCount: syllables.length, currSyllableIndex: 0, rand: () => 0.5,
    };
    applyMorphology(runtime, context, { template: "suffixed", suffix });
    const { written, syllables: whole } = context.word;
    return { word: written.clean, joined: writeSounds(whole.slice(0, syllables.length)), whole: writeSounds(whole) };
  };
}
