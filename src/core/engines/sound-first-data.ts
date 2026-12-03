import data from "./data/sound-first-v1.json" with { type: "json" };

/** One observed vowel-to-vowel window before syllable boundaries and stress. */
export interface SoundFirstTransition {
  readonly leftVowel: string;
  readonly consonants: readonly string[];
  readonly rightVowel: string;
  readonly weight: number;
}

interface SoundFirstTables {
  readonly auditedOnsets: ReadonlySet<string>;
  readonly transitions: readonly SoundFirstTransition[];
}

let tables: SoundFirstTables | undefined;

export function loadSoundFirstTables(): SoundFirstTables {
  return tables ??= {
    auditedOnsets: new Set(data.auditedOnsets),
    transitions: Object.entries(data.transitions).map(([window, weight]) => {
      const sounds = window.split(" ");
      return { leftVowel: sounds[0], consonants: sounds.slice(1, -1), rightVowel: sounds[sounds.length - 1], weight };
    }),
  };
}
