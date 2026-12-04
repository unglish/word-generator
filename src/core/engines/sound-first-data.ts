import data from "./data/sound-first-v1.json" with { type: "json" };
import positions from "./data/sound-first-positions-v1.json" with { type: "json" };

/** One observed vowel-to-vowel window before syllable boundaries and stress. */
export interface SoundFirstTransition {
  readonly leftVowel: string;
  readonly consonants: readonly string[];
  readonly rightVowel: string;
  /** All observed occurrences, including those in disyllables. */
  readonly weight: number;
  /** Occurrences in roots of three or more nuclei, by the right vowel's position. */
  readonly internalWeight: number;
  readonly finalWeight: number;
}

export interface SoundFirstTables {
  readonly auditedOnsets: ReadonlySet<string>;
  readonly transitions: readonly SoundFirstTransition[];
}

let tables: SoundFirstTables | undefined;

export function loadSoundFirstTables(): SoundFirstTables {
  const internal: Readonly<Record<string, number>> = positions.internal;
  const final: Readonly<Record<string, number>> = positions.final;
  return tables ??= {
    auditedOnsets: new Set(data.auditedOnsets),
    transitions: Object.entries(data.transitions).map(([window, weight]) => {
      const sounds = window.split(" ");
      return {
        leftVowel: sounds[0], consonants: sounds.slice(1, -1), rightVowel: sounds[sounds.length - 1], weight,
        internalWeight: internal[window] ?? 0, finalWeight: final[window] ?? 0,
      };
    }),
  };
}
