/** Vowel harmony: a root takes its vowels from one group, and its suffixes follow. */
import type { VowelHarmonyRules } from "../config/language.js";
import type { Syllable } from "../types.js";

export interface VowelHarmony {
  readonly groups: readonly (readonly string[])[];
  /** Each vowel's group and its place there. A neutral vowel has no entry. */
  readonly places: ReadonlyMap<string, { readonly group: number; readonly index: number }>;
}

/** The index of a group, or undefined while every vowel so far is neutral. */
export type HarmonyGroup = number | undefined;

export function buildVowelHarmony(rules: VowelHarmonyRules | undefined): VowelHarmony | undefined {
  if (!rules) return undefined;
  const { groups } = rules;
  return {
    groups,
    places: new Map(groups.flatMap((sounds, group) => sounds.map((sound, index) => [sound, { group, index }] as const))),
  };
}

/** The group of the first vowel that has one. */
export function harmonyGroup(harmony: VowelHarmony | undefined, syllables: Iterable<Syllable>): HarmonyGroup {
  if (!harmony) return undefined;
  for (const { nucleus } of syllables) {
    for (const { sound } of nucleus) {
      const place = harmony.places.get(sound);
      if (place) return place.group;
    }
  }
  return undefined;
}

export function fitsHarmony(harmony: VowelHarmony | undefined, group: HarmonyGroup, sound: string): boolean {
  const place = harmony?.places.get(sound);
  return !place || group === undefined || place.group === group;
}

/** The sound's counterpart in this group. Neutral vowels and consonants stay as they are. */
export function harmonize(harmony: VowelHarmony | undefined, group: HarmonyGroup, sound: string): string {
  const place = harmony?.places.get(sound);
  return !harmony || !place || group === undefined ? sound : harmony.groups[group][place.index];
}
